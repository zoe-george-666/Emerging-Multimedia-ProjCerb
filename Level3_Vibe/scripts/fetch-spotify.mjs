#!/usr/bin/env node
/* ==========================================================================
   Pull playlist + track info from the Spotify Web API and write it to
   data/spotify-data.js for the site to read.

   Usage:  node scripts/fetch-spotify.mjs --login   (once: log in with Spotify)
           node scripts/fetch-spotify.mjs           (Node 18+, no npm install)

   Spotify only returns a playlist's songs to a logged-in user, so the first
   run with --login opens a Spotify sign-in page and saves a refresh token to
   .env. Add this Redirect URI to the app in the Spotify dashboard first:
     http://127.0.0.1:8888/callback

   Needs a .env file in the project root with:
     SPOTIFY_CLIENT_ID=...
     SPOTIFY_CLIENT_SECRET=...
   Which playlists/songs to pull + your curator notes: scripts/playlists.config.json
   ========================================================================== */

import { readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { exec } from "node:child_process";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const API = "https://api.spotify.com/v1";
const REDIRECT_URI = "http://127.0.0.1:8888/callback";
const SCOPES = "playlist-read-private playlist-read-collaborative";

/* ---------- env ---------- */
async function loadEnv() {
  try {
    const raw = await readFile(path.join(ROOT, ".env"), "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch { /* no .env file; fall back to real env vars */ }
}

function die(msg) {
  console.error(`\n✖ ${msg}\n`);
  process.exit(1);
}

/* ---------- auth ---------- */
function creds() {
  const { SPOTIFY_CLIENT_ID: id, SPOTIFY_CLIENT_SECRET: secret } = process.env;
  if (!id || !secret) die("Missing SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET. Copy .env.example to .env and fill them in.");
  return { id, secret };
}

async function tokenRequest(params) {
  const { id, secret } = creds();
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(`${id}:${secret}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams(params).toString(),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = new Error(`Spotify token request failed (${res.status}): ${body.error_description || body.error || "unknown"}`);
    e.status = res.status;
    throw e;
  }
  return body;
}

// Save/replace a KEY=value line in .env.
async function saveEnv(key, value) {
  const file = path.join(ROOT, ".env");
  let raw = "";
  try { raw = await readFile(file, "utf8"); } catch {}
  const line = `${key}=${value}`;
  raw = new RegExp(`^${key}=.*$`, "m").test(raw)
    ? raw.replace(new RegExp(`^${key}=.*$`, "m"), line)
    : raw.replace(/\n?$/, "\n") + line + "\n";
  await writeFile(file, raw);
}

// One-time browser login (Authorization Code flow). Stores a refresh token in .env.
async function login() {
  const { id } = creds();
  const state = randomBytes(12).toString("hex");
  const url = "https://accounts.spotify.com/authorize?" + new URLSearchParams({
    client_id: id, response_type: "code", redirect_uri: REDIRECT_URI, scope: SCOPES, state,
  });

  const code = await new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      const u = new URL(req.url, REDIRECT_URI);
      if (u.pathname !== "/callback") { res.writeHead(404).end(); return; }
      const err = u.searchParams.get("error");
      const ok = !err && u.searchParams.get("state") === state && u.searchParams.get("code");
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(ok
        ? "<h2>Pairings is connected to Spotify.</h2><p>You can close this tab and go back to the terminal.</p>"
        : `<h2>Spotify login didn't work.</h2><p>${err || "State mismatch"}. Check the terminal.</p>`);
      server.close();
      ok ? resolve(ok) : reject(new Error(`Login failed: ${err || "state mismatch"}`));
    });
    server.on("error", (e) => reject(new Error(`Couldn't listen on 127.0.0.1:8888 (${e.code}). Is something else using that port?`)));
    server.listen(8888, "127.0.0.1", () => {
      console.log("\nOpening Spotify login in your browser. If it doesn't open, paste this link:\n\n  " + url + "\n");
      exec(`${process.platform === "darwin" ? "open" : process.platform === "win32" ? "start \"\"" : "xdg-open"} "${url}"`);
    });
  });

  const tok = await tokenRequest({ grant_type: "authorization_code", code, redirect_uri: REDIRECT_URI });
  await saveEnv("SPOTIFY_REFRESH_TOKEN", tok.refresh_token);
  process.env.SPOTIFY_REFRESH_TOKEN = tok.refresh_token;
  console.log("✓ Logged in. Refresh token saved to .env (git-ignored).\n");
  return tok.access_token;
}

async function getToken() {
  if (process.argv.includes("--login")) return login();
  const refresh = process.env.SPOTIFY_REFRESH_TOKEN;
  if (refresh) {
    try {
      const tok = await tokenRequest({ grant_type: "refresh_token", refresh_token: refresh });
      if (tok.refresh_token) await saveEnv("SPOTIFY_REFRESH_TOKEN", tok.refresh_token);
      return tok.access_token;
    } catch (e) {
      die(`${e.message}\nThe saved login has expired or was revoked. Run: node scripts/fetch-spotify.mjs --login`);
    }
  }
  console.log("(Not logged in: song and featured info will load, but playlists need: node scripts/fetch-spotify.mjs --login)\n");
  try {
    return (await tokenRequest({ grant_type: "client_credentials" })).access_token;
  } catch (e) {
    die(`${e.message}. Double-check the Client ID and Secret.`);
  }
}

/* ---------- API helper with rate-limit retry ---------- */
let TOKEN;
async function api(url, { allow404 = false } = {}) {
  const full = url.startsWith("http") ? url : API + url;
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(full, { headers: { Authorization: `Bearer ${TOKEN}` } });
    if (res.status === 429) {
      const wait = Number(res.headers.get("retry-after") || 2);
      console.log(`  …rate limited, waiting ${wait}s`);
      await new Promise((r) => setTimeout(r, wait * 1000));
      continue;
    }
    if (res.status === 404 && allow404) return null;
    if (!res.ok) {
      const body = await res.text();
      const err = new Error(`${res.status} on ${full}\n  ${body.slice(0, 300)}`);
      err.status = res.status;
      throw err;
    }
    return res.json();
  }
  throw new Error(`Gave up after repeated rate limits: ${full}`);
}

/* ---------- parsing ---------- */
// Accepts a share link, a spotify: URI, or a bare ID.
function parseId(input, kind) {
  if (!input || /PASTE/i.test(input)) return null;
  const s = String(input).trim();
  const link = s.match(new RegExp(`open\\.spotify\\.com/(?:intl-[a-z]+/)?${kind}/([A-Za-z0-9]+)`));
  if (link) return link[1];
  const uri = s.match(new RegExp(`^spotify:${kind}:([A-Za-z0-9]+)$`));
  if (uri) return uri[1];
  return /^[A-Za-z0-9]{22}$/.test(s) ? s : null;
}

// Pick the image closest to ~300px wide (good for cards, light on bandwidth).
function pickImage(images = []) {
  if (!images.length) return null;
  return [...images].sort((a, b) => Math.abs((a.width || 640) - 300) - Math.abs((b.width || 640) - 300))[0].url;
}

function decodeEntities(s = "") {
  return s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/<[^>]+>/g, "");
}

function slimTrack(t) {
  return {
    id: t.id,
    uri: t.uri,
    name: t.name,
    artists: (t.artists || []).map((a) => a.name),
    album: t.album?.name,
    durationMs: t.duration_ms,
    image: pickImage(t.album?.images),
    spotifyUrl: t.external_urls?.spotify,
  };
}

/* ---------- fetchers ---------- */
async function fetchPlaylist(id, market, maxTracks) {
  const pl = await api(`/playlists/${id}?market=${market}`);

  // Spotify has renamed playlist paging over time (`tracks` → `items`);
  // handle both shapes so this keeps working.
  let page = pl.tracks ?? pl.items ?? null;
  if (!page || !Array.isArray(page.items)) {
    page = await api(`/playlists/${id}/items?market=${market}&limit=100`, { allow404: true })
        ?? await api(`/playlists/${id}/tracks?market=${market}&limit=100`);
  }

  const tracks = [];
  while (page) {
    for (const entry of page.items || []) {
      const t = entry.track ?? entry.item;
      if (!t || t.type !== "track" || t.is_local || !t.id) continue;   // skip episodes/local files
      tracks.push(slimTrack(t));
      if (tracks.length >= maxTracks) break;
    }
    if (tracks.length >= maxTracks || !page.next) break;
    page = await api(page.next);
  }

  return {
    id: pl.id,
    uri: pl.uri,
    name: pl.name,
    spotifyDescription: decodeEntities(pl.description),
    image: pickImage(pl.images),
    spotifyUrl: pl.external_urls?.spotify,
    totalTracks: (pl.tracks ?? pl.items)?.total ?? tracks.length,
    tracks,
  };
}

async function fetchTrack(id, market) {
  return slimTrack(await api(`/tracks/${id}?market=${market}`));
}

/* ---------- main ---------- */
async function main() {
  await loadEnv();
  const config = JSON.parse(await readFile(path.join(ROOT, "scripts/playlists.config.json"), "utf8"));
  const market = config.market || "CA";
  TOKEN = await getToken();

  const playlists = [];
  for (const entry of config.playlists || []) {
    const id = parseId(entry.spotify, "playlist");
    if (!id) { console.log(`• Skipping "${entry.name || "playlist"}": no Spotify link set yet.`); continue; }
    try {
      console.log(`• Playlist ${id}`);
      const p = await fetchPlaylist(id, market, entry.maxTracks || 50);
      playlists.push({
        ...p,
        name: entry.name || p.name,
        description: entry.description ?? p.spotifyDescription,
        space: entry.space,
        genres: entry.genres || [],
        moods: entry.moods || [],
        forWho: entry.forWho,
        why: entry.why,
      });
      console.log(`  ✓ ${p.name}: ${p.tracks.length} tracks`);
    } catch (err) {
      console.warn(`  ✖ Couldn't load playlist ${id}: ${err.message}`);
      if (err.status === 401) {
        console.warn("    Tip: Spotify needs you logged in to read playlist songs. Run: node scripts/fetch-spotify.mjs --login");
      } else if (err.status === 403 || err.status === 404) {
        console.warn("    Tip: the playlist must be public, and Spotify blocks API access to its own editorial/algorithmic playlists. Use one you made.");
      }
    }
  }

  const featured = [];
  for (const entry of config.featured || []) {
    const id = parseId(entry.spotify, "track");
    if (!id) { console.log("• Skipping a featured song: no Spotify link set yet."); continue; }
    try {
      const t = await fetchTrack(id, market);
      featured.push({ ...t, note: entry.note });
      console.log(`  ✓ Featured: ${t.name} by ${t.artists.join(", ")}`);
    } catch (err) {
      console.warn(`  ✖ Couldn't load track ${id}: ${err.message}`);
    }
  }

  // Blog: one song per post + the "Recently playing" list.
  const blogPosts = {};
  const blogRecent = [];
  for (const [postId, link] of Object.entries(config.blog?.posts || {})) {
    const id = parseId(link, "track");
    if (!id) continue;
    try {
      blogPosts[postId] = await fetchTrack(id, market);
      console.log(`  ✓ Blog "${postId}": ${blogPosts[postId].name} by ${blogPosts[postId].artists.join(", ")}`);
    } catch (err) { console.warn(`  ✖ Couldn't load blog track ${id}: ${err.message}`); }
  }
  for (const link of config.blog?.recent || []) {
    const id = parseId(link, "track");
    if (!id) continue;
    try { blogRecent.push(await fetchTrack(id, market)); }
    catch (err) { console.warn(`  ✖ Couldn't load recent track ${id}: ${err.message}`); }
  }
  if (Object.keys(blogPosts).length || blogRecent.length) {
    const blogJs =
      "/* Generated by scripts/fetch-spotify.mjs; don't edit by hand, re-run the script.\n" +
      "   Swaps the songs in data/blog-data.js for real Spotify tracks; post text stays as written there. */\n" +
      "(function (d) {\n" +
      "  var b = window.ATOB_BLOG;\n" +
      "  if (!b) return;\n" +
      "  b.posts.forEach(function (p) { if (d.posts[p.id]) p.song = d.posts[p.id]; });\n" +
      "  if (d.recent.length) b.recent = d.recent;\n" +
      `})(${JSON.stringify({ posts: blogPosts, recent: blogRecent }, null, 2)});\n`;
    await writeFile(path.join(ROOT, "data/blog-spotify-data.js"), blogJs);
    console.log(`  ✓ Wrote data/blog-spotify-data.js (${Object.keys(blogPosts).length} posts, ${blogRecent.length} recent).`);
  }

  if (!playlists.length && !featured.length) {
    die("Nothing was fetched, so data/spotify-data.js was left alone. Add Spotify links to scripts/playlists.config.json.");
  }

  // Anything not fetched keeps its placeholder: the site merges per-section.
  const out = { source: "spotify", generatedAt: new Date().toISOString(), playlists, featured };
  const js =
    "/* Generated by scripts/fetch-spotify.mjs; don't edit by hand, re-run the script. */\n" +
    "(function (d) {\n" +
    "  var base = window.ATOB_DATA || {};\n" +
    "  window.ATOB_DATA = {\n" +
    "    source: d.source, generatedAt: d.generatedAt,\n" +
    "    playlists: d.playlists.length ? d.playlists : base.playlists,\n" +
    "    featured: d.featured.length ? d.featured : base.featured\n" +
    "  };\n" +
    `})(${JSON.stringify(out, null, 2)});\n`;

  await writeFile(path.join(ROOT, "data/spotify-data.js"), js);
  console.log(`\n✓ Wrote data/spotify-data.js (${playlists.length} playlists, ${featured.length} featured songs). Refresh the page.\n`);
}

main().catch((err) => die(err.message));
