/* ==========================================================================
   Sample Playlists page
   ========================================================================== */

(() => {
  const data = window.ATOB_DATA || { playlists: [], featured: [] };
  const playlists = data.playlists || [];
  const featured = data.featured || [];

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const VISIBLE_ROWS = 5;

  let plIndex = 0;          // which playlist tab is showing
  let showAll = false;
  let ctx = null;           // what is queued: { source, queue, index }
  let seeking = false;      // true while the user drags a seek bar

  /* ---------- Helpers ---------- */

  const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const fmt = (ms = 0) => {
    const s = Math.max(0, Math.floor(ms / 1000));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  };

  const fmtLong = (ms) => {
    const m = Math.round(ms / 60000);
    return m >= 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : `${m} min`;
  };

  const artists = (t) => (Array.isArray(t.artists) ? t.artists.join(", ") : t.artists || "");

  const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

  function artHTML(item, foot) {
    if (item.image) return `<img src="${esc(item.image)}" alt="" loading="lazy">`;
    const v = item.art ?? hash(item.id || item.name) % 4;
    return `<div class="art-gen ag-v${v}"><span class="ag-title">${esc(item.name)}</span><span class="ag-foot">${esc(foot || "Pairings")}</span></div>`;
  }

  const plSource = (p) => `pl:${p.id}`;
  const isActive = (source, index) => ctx && ctx.source === source && (index === undefined || ctx.index === index);

  /* ---------- Toast ---------- */

  const toastEl = $("#toast");
  let toastTimer;
  const shown = new Set();
  function toast(msg) {
    if (shown.has(msg)) return;   // each message once per visit
    shown.add(msg);
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 4200);
  }
  Player.onNotice(toast);

  /* ---------- Queue control ---------- */

  function playFrom(source, queue, index) {
    ctx = { source, queue, index };
    Player.load(queue[index], true);
  }

  function next() {
    if (!ctx) return;
    if (ctx.source === "featured") return playFrom("featured", featured, (ctx.index + 1) % featured.length);
    if (ctx.index < ctx.queue.length - 1) playFrom(ctx.source, ctx.queue, ctx.index + 1);
    else { Player.pause(); Player.seek(0); }
  }

  function prev() {
    if (!ctx) return;
    if (Player.state.position > 3000) return Player.seek(0);
    if (ctx.source === "featured") return playFrom("featured", featured, (ctx.index - 1 + featured.length) % featured.length);
    if (ctx.index > 0) playFrom(ctx.source, ctx.queue, ctx.index - 1);
    else Player.seek(0);
  }

  Player.onEnded(next);

  /* ---------- Render: tabs ---------- */

  function renderTabs() {
    const wrap = $("#playlistTabs");
    if (playlists.length < 2) { wrap.hidden = true; return; }
    wrap.innerHTML = playlists.map((p, i) => `
      <button class="tab" role="tab" type="button" data-index="${i}" aria-selected="${i === plIndex}" aria-controls="playerCard">
        <span class="tab-dot" aria-hidden="true"></span>${esc(p.name)}
      </button>`).join("");
  }

  $("#playlistTabs").addEventListener("click", (e) => {
    const b = e.target.closest(".tab");
    if (!b) return;
    plIndex = Number(b.dataset.index);
    showAll = false;
    renderTabs();
    renderPlaylist();
    update(Player.state);
  });

  /* ---------- Render: playlist card ---------- */

  function renderPlaylist() {
    const p = playlists[plIndex];
    if (!p) { $("#plTitle").textContent = "No playlists yet"; return; }

    const total = p.tracks.reduce((a, t) => a + (t.durationMs || 0), 0);
    const count = p.totalTracks || p.tracks.length;

    $("#plArt").innerHTML = artHTML(p, `${count} tracks`);
    $("#plTitle").textContent = p.name;
    // Only show a runtime when every track is loaded (big playlists are trimmed to a sample).
    const runtime = p.tracks.length >= count ? ` · ${fmtLong(total)}` : "";
    $("#plMeta").textContent = `${count} tracks${runtime}${p.space ? ` · ${p.space}` : ""}`;
    $("#plTags").innerHTML =
      (p.genres || []).map((g) => `<li class="tag tag-genre">${esc(g)}</li>`).join("") +
      (p.moods || []).map((m) => `<li class="tag tag-mood">${esc(m)}</li>`).join("");
    $("#plDesc").innerHTML =
      (p.description ? `<p>${esc(p.description)}</p>` : "") +
      (p.forWho ? `<p><b>Who it's for:</b> ${esc(p.forWho)}</p>` : "") +
      (p.why ? `<p><b>Why it works:</b> ${esc(p.why)}</p>` : "");

    const link = $("#plSpotify");
    link.hidden = !p.spotifyUrl;
    if (p.spotifyUrl) link.href = p.spotifyUrl;

    $("#trackList").innerHTML = p.tracks.map((t, i) => `
      <li class="${!showAll && i >= VISIBLE_ROWS ? "is-hidden" : ""}">
        <button class="track" type="button" data-index="${i}" aria-label="Play ${esc(t.name)} by ${esc(artists(t))}">
          <span class="t-num"><span class="t-num-text">${String(i + 1).padStart(2, "0")}</span><span class="eq" aria-hidden="true"><i></i><i></i><i></i></span></span>
          <span class="t-main"><span class="t-name">${esc(t.name)}</span><span class="t-artist">${esc(artists(t))}</span></span>
          <span class="t-dur">${fmt(t.durationMs)}</span>
        </button>
      </li>`).join("");

    const btn = $("#showAllBtn");
    btn.hidden = p.tracks.length <= VISIBLE_ROWS;
    btn.textContent = showAll ? "Show fewer" : `Show all ${p.tracks.length} tracks`;
  }

  $("#trackList").addEventListener("click", (e) => {
    const row = e.target.closest(".track");
    if (!row) return;
    const p = playlists[plIndex];
    const i = Number(row.dataset.index);
    if (isActive(plSource(p), i)) Player.state.isPaused ? Player.play() : Player.pause();
    else playFrom(plSource(p), p.tracks, i);
  });

  $("#showAllBtn").addEventListener("click", () => {
    showAll = !showAll;
    renderPlaylist();
    update(Player.state);
  });

  /* ---------- Render: featured cards ---------- */

  function renderFeatured() {
    const grid = $("#featuredGrid");
    if (!featured.length) { grid.closest(".featured").hidden = true; return; }
    grid.innerHTML = featured.map((t, i) => `
      <article class="glass feat-card ${["tint-green", "tint-pink", ""][i % 3]}" data-scope="featured" data-index="${i}">
        <span class="pill pill-dark feat-badge">Now playing</span>
        <div class="art art-sm">${artHTML(t, artists(t))}</div>
        <p class="feat-name">${esc(t.name)}</p>
        <p class="feat-artist">${esc(artists(t))}</p>
        ${t.note ? `<p class="feat-note">&ldquo;${esc(t.note)}&rdquo;</p>` : ""}
        <div class="feat-progress">
          <input class="seek" type="range" min="0" max="1000" value="0" step="1" aria-label="Seek ${esc(t.name)}" data-role="seek">
          <p class="time time-sm"><span data-role="cur">00:00</span> / <span data-role="dur">${fmt(t.durationMs)}</span></p>
        </div>
        <div class="controls" role="group" aria-label="Controls for ${esc(t.name)}">
          <button class="ctl" data-action="prev" aria-label="Previous featured song"><svg><use href="#i-prev"/></svg></button>
          <button class="ctl ctl-lg" data-action="play" aria-label="Play ${esc(t.name)}"><svg><use href="#i-play"/></svg></button>
          <button class="ctl ctl-lg" data-action="pause" aria-label="Pause"><svg><use href="#i-pause"/></svg></button>
          <button class="ctl" data-action="next" aria-label="Next featured song"><svg><use href="#i-next"/></svg></button>
        </div>
        ${t.spotifyUrl ? `<a class="spotify-link feat-link" href="${esc(t.spotifyUrl)}" target="_blank" rel="noopener">Open in Spotify &#8599;</a>` : ""}
      </article>`).join("");
  }

  /* ---------- Controls (delegated for every scope) ---------- */

  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".ctl");
    if (!btn) return;
    const scopeEl = btn.closest("[data-scope]");
    const action = btn.dataset.action;

    let source, queue, index;
    if (scopeEl.dataset.scope === "playlist") {
      const p = playlists[plIndex];
      source = plSource(p); queue = p.tracks; index = 0;
    } else {
      source = "featured"; queue = featured; index = Number(scopeEl.dataset.index);
    }
    const mine = scopeEl.dataset.scope === "playlist" ? isActive(source) : isActive(source, index);

    if (action === "play")  mine ? Player.play() : playFrom(source, queue, index);
    if (action === "pause" && mine) Player.pause();
    if (action === "next")  mine ? next() : playFrom(source, queue, scopeEl.dataset.scope === "featured" ? (index + 1) % queue.length : 0);
    if (action === "prev")  mine ? prev() : playFrom(source, queue, scopeEl.dataset.scope === "featured" ? (index - 1 + queue.length) % queue.length : 0);
  });

  // Seek bars
  document.addEventListener("input", (e) => {
    if (e.target.dataset.role !== "seek") return;
    seeking = true;
    const el = e.target;
    el.style.setProperty("--p", `${el.value / 10}%`);
    const time = el.closest("[data-scope]").querySelector('[data-role="cur"]');
    if (time) time.textContent = fmt((el.value / 1000) * Player.state.duration);
  });
  document.addEventListener("change", (e) => {
    if (e.target.dataset.role !== "seek") return;
    seeking = false;
    Player.seek((e.target.value / 1000) * Player.state.duration);
  });

  /* ---------- State -> UI ---------- */

  function setProgress(scopeEl, active, s, fallbackDur) {
    const seek = $('[data-role="seek"]', scopeEl);
    const cur = $('[data-role="cur"]', scopeEl);
    const dur = $('[data-role="dur"]', scopeEl);
    const d = active ? s.duration : fallbackDur || 0;
    const pos = active ? s.position : 0;
    seek.disabled = !active;
    if (!seeking || !active) {
      const pct = d ? (pos / d) * 1000 : 0;
      seek.value = pct;
      seek.style.setProperty("--p", `${pct / 10}%`);
      cur.textContent = fmt(pos);
    }
    dur.textContent = fmt(d);
    $('[data-action="play"]', scopeEl).classList.toggle("is-on", active && !s.isPaused);
    $('[data-action="pause"]', scopeEl).classList.toggle("is-on", active && s.isPaused);
  }

  function update(s) {
    const p = playlists[plIndex];
    const playing = !!s.track && !s.isPaused;
    document.body.classList.toggle("is-playing", playing);

    // Main card
    if (p) {
      const card = $("#playerCard");
      const active = isActive(plSource(p));
      card.classList.toggle("is-active", active);
      card.classList.toggle("is-playing", active && playing);

      $$(".track", card).forEach((row) => {
        const on = active && Number(row.dataset.index) === ctx.index;
        row.classList.toggle("is-current", on);
        row.classList.toggle("is-playing", on && playing);
        if (on) row.setAttribute("aria-current", "true"); else row.removeAttribute("aria-current");
        // reveal the current row if it is past the fold
        if (on && row.parentElement.classList.contains("is-hidden")) row.parentElement.classList.remove("is-hidden");
      });

      const pill = $("#nowPill");
      pill.textContent = active ? (playing ? "Now playing" : "Paused") : "Press play";

      const t = active ? s.track : null;
      $("#npLine").innerHTML = t ? `<strong>${esc(t.name)}</strong>${esc(artists(t))}` : "";

      setProgress(card, active, s, p.tracks[0]?.durationMs);
    }

    // Tabs: dot shows which playlist is live
    $$(".tab").forEach((tab) => {
      const tp = playlists[Number(tab.dataset.index)];
      tab.classList.toggle("is-live", isActive(plSource(tp)) && playing);
    });

    // Featured cards
    $$(".feat-card").forEach((card) => {
      const i = Number(card.dataset.index);
      const active = isActive("featured", i);
      card.classList.toggle("is-active", active);
      card.classList.toggle("is-playing", active && playing);
      setProgress(card, active, s, featured[i].durationMs);
    });

    // Header ticker
    const label = s.track ? `${s.track.name} by ${artists(s.track)}` : "Playlists";
    const ticker = $("#tickerText");
    if (ticker.textContent !== label) {
      ticker.textContent = label;
      const win = ticker.parentElement;
      win.classList.remove("is-scrolling");
      const overflow = ticker.scrollWidth - win.clientWidth;
      if (overflow > 0) {
        ticker.style.setProperty("--shift", `-${overflow + 8}px`);
        win.classList.add("is-scrolling");
      }
    }
  }

  Player.onChange(update);

  /* ---------- Keyboard: space = play/pause, arrows = prev/next ---------- */

  document.addEventListener("keydown", (e) => {
    const tag = e.target.tagName;
    if (["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(tag) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === "Space") {
      e.preventDefault();
      const s = Player.state;
      if (!s.track) { const p = playlists[plIndex]; if (p) playFrom(plSource(p), p.tracks, 0); }
      else s.isPaused ? Player.play() : Player.pause();
    }
    if (e.code === "ArrowRight") next();
    if (e.code === "ArrowLeft") prev();
  });

  /* ---------- Mobile nav ---------- */

  const navToggle = $("#navToggle");
  const nav = $("#siteNav");
  navToggle.addEventListener("click", () => {
    const open = navToggle.getAttribute("aria-expanded") !== "true";
    navToggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
  });
  $$("a", nav).forEach((a) => a.addEventListener("click", () => {
    navToggle.setAttribute("aria-expanded", "false");
    nav.classList.toggle("is-open", false);
  }));

  /* ---------- Go ---------- */

  renderTabs();
  renderPlaylist();
  renderFeatured();
  update(Player.state);
})();
