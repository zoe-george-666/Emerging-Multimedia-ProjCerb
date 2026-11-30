/* ==========================================================================
   Tasting Notes (blog) page
   - Latest post hero, older posts with tag filter + "Load older posts"
   - Full post opens in a reader dialog (deep-linkable: blog.html#post-id)
   - Every post pairs with a song; "Recently playing" is the page's player
   ========================================================================== */

(() => {
  const data = window.ATOB_BLOG || { posts: [], recent: [] };
  const posts = data.posts || [];
  const recent = data.recent || [];
  const hero = posts[0];
  const older = posts.slice(1);
  const PAGE = 2;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  let ctx = null;        // { source, queue, index }
  let seeking = false;
  let filter = "All";
  let shownCount = PAGE;

  /* ---------- Helpers ---------- */

  const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (ms = 0) => {
    const s = Math.max(0, Math.floor(ms / 1000));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  };
  const artists = (t) => (Array.isArray(t.artists) ? t.artists.join(", ") : t.artists || "");
  const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const fmtDate = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-CA", { month: "long", day: "numeric", year: "numeric" });

  function artHTML(item, title, foot) {
    if (item.image) return `<img src="${esc(item.image)}" alt="" loading="lazy">`;
    const v = item.art ?? hash(item.id || title) % 4;
    return `<div class="art-gen ag-v${v}"><span class="ag-title">${esc(title)}</span><span class="ag-foot">${esc(foot || "Tasting Notes")}</span></div>`;
  }

  const postSource = (p) => `post:${p.id}`;
  const findPost = (id) => posts.find((p) => p.id === id);

  /* ---------- Toast ---------- */

  const toastEl = $("#toast");
  let toastTimer;
  const toasted = new Set();
  function toast(msg, { once = false } = {}) {
    if (once && toasted.has(msg)) return;
    toasted.add(msg);
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 4200);
  }
  Player.onNotice((m) => toast(m, { once: true }));

  /* ---------- Queue ---------- */

  function playFrom(source, queue, index) {
    ctx = { source, queue, index };
    Player.load(queue[index], true);
  }
  function next() {
    if (!ctx) return playFrom("recent", recent, 0);
    if (ctx.index < ctx.queue.length - 1) ctx.index++;
    else if (ctx.source === "recent") ctx.index = 0;
    else return playFrom("recent", recent, 0); // a post's song finished: carry on into the recent list
    Player.load(ctx.queue[ctx.index], true);
  }
  function prev() {
    if (!ctx) return playFrom("recent", recent, 0);
    if (Player.state.position > 3000 || ctx.index === 0) return Player.seek(0);
    ctx.index--;
    Player.load(ctx.queue[ctx.index], true);
  }
  Player.onEnded(() => { if (ctx && ctx.source === "recent") next(); });

  function toggle(source, queue, index) {
    const same = ctx && ctx.source === source && ctx.index === index;
    if (same) Player.state.isPaused ? Player.play() : Player.pause();
    else playFrom(source, queue, index);
  }

  /* ---------- Render ---------- */

  const playBtn = (p, cls = "art-play") =>
    `<button class="${cls}" type="button" data-play="${esc(p.id)}" aria-label="Play ${esc(p.song.name)}"><svg><use href="#i-play"/></svg></button>`;

  function renderHero() {
    const el = $("#heroPost");
    if (!hero) { el.hidden = true; return; }
    el.innerHTML = `
      <div class="hp-song">
        <div class="hp-art-wrap">
          <div class="art hp-art">${artHTML(hero.song, hero.song.name, artists(hero.song))}</div>
          ${playBtn(hero)}
        </div>
        <p class="hp-name">${esc(hero.song.name)}</p>
        <p class="hp-artist">${esc(artists(hero.song))}</p>
      </div>
      <div class="hp-copy">
        <p class="post-meta"><span class="pill pill-dark">Latest</span> <time datetime="${hero.date}">${fmtDate(hero.date)}</time></p>
        <h2 class="hp-title">${esc(hero.title)}</h2>
        <p class="hp-excerpt">${esc(hero.excerpt)}</p>
        <a class="btn btn-dark btn-sm" href="#${esc(hero.id)}" data-open="${esc(hero.id)}">Read the full notes</a>
      </div>`;
  }

  function renderChips() {
    const tags = ["All", ...new Set(older.flatMap((p) => p.tags))];
    $("#filterChips").innerHTML = tags.map((t) =>
      `<button class="tab" type="button" data-tag="${esc(t)}" aria-pressed="${t === filter}">${esc(t)}</button>`
    ).join("");
  }

  function filtered() {
    return filter === "All" ? older : older.filter((p) => p.tags.includes(filter));
  }

  function renderPosts(focusFrom) {
    const list = filtered();
    const visible = list.slice(0, shownCount);
    $("#postList").innerHTML = visible.map((p, i) => `
      <article class="glass post-card ${i % 2 ? "tint-green" : "tint-pink"}${focusFrom !== undefined && i >= focusFrom ? " is-new" : ""}">
        <div class="pc-art-wrap">
          <div class="art art-sm">${artHTML(p, p.title)}</div>
          ${playBtn(p)}
        </div>
        <div class="pc-copy">
          <p class="post-meta"><time datetime="${p.date}">${fmtDate(p.date)}</time></p>
          <h3 class="post-title">${esc(p.title)}</h3>
          <p class="post-excerpt">${esc(p.excerpt)}</p>
          <p class="post-song"><span aria-hidden="true">&#9835;</span> ${esc(p.song.name)} &middot; ${esc(artists(p.song))}</p>
          <ul class="tags">${p.tags.map((t) => `<li class="tag tag-genre">${esc(t)}</li>`).join("")}</ul>
          <a class="post-more" href="#${esc(p.id)}" data-open="${esc(p.id)}">Read more here &rarr;</a>
        </div>
      </article>`).join("") || `<p class="empty">Nothing tagged ${esc(filter)} yet.</p>`;

    const more = $("#loadMore");
    more.hidden = shownCount >= list.length;

    if (focusFrom !== undefined) {
      const first = $$(".post-card", $("#postList"))[focusFrom];
      first?.querySelector(".post-more")?.focus({ preventScroll: true });
    }
    update(Player.state);
  }

  function renderRecent() {
    $("#recentList").innerHTML = recent.map((t, i) => `
      <li>
        <button class="track" type="button" data-recent="${i}">
          <span class="t-num">
            <span class="thumb">${artHTML(t, "", "")}</span>
            <span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>
          </span>
          <span class="t-main"><span class="t-name">${i + 1}. ${esc(t.name)}</span><span class="t-artist">${esc(artists(t))}</span></span>
          <span class="t-dur">${fmt(t.durationMs)}</span>
        </button>
      </li>`).join("");
  }

  /* ---------- Post reader ---------- */

  const dialog = $("#postDialog");

  function openPost(id, { updateUrl = true } = {}) {
    const p = findPost(id);
    if (!p) return;
    $("#pdBody").innerHTML = `
      <header class="pd-head">
        <div class="pc-art-wrap pd-art-wrap">
          <div class="art art-sm">${artHTML(p, p.title)}</div>
        </div>
        <div>
          <p class="post-meta"><time datetime="${p.date}">${fmtDate(p.date)}</time></p>
          <h2 class="pd-title" id="pdTitle">${esc(p.title)}</h2>
          <ul class="tags">${p.tags.map((t) => `<li class="tag tag-genre">${esc(t)}</li>`).join("")}</ul>
        </div>
      </header>

      <div class="pd-pairing">
        <button class="btn btn-dark pd-play" type="button" data-play="${esc(p.id)}">
          <svg aria-hidden="true"><use href="#i-play"/></svg><span class="lbl">Play the pairing</span>
        </button>
        <p><strong>${esc(p.song.name)}</strong><br>${esc(artists(p.song))} &middot; ${fmt(p.song.durationMs)}</p>
      </div>

      <div class="pd-text">${p.body.map((para) => `<p>${esc(para)}</p>`).join("")}</div>

      <h3 class="card-kicker">On the label</h3>
      <dl class="notes">${Object.entries(p.notes || {}).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>

      <div class="pd-foot">
        <button class="link-btn" type="button" data-copy="${esc(p.id)}">Copy link to this post</button>
        <a class="btn btn-light btn-sm" href="rates.html#hire">Want this for your space?</a>
      </div>`;
    if (!dialog.open) dialog.showModal();
    $("#pdBody").scrollTop = 0;
    dialog.scrollTop = 0;
    if (updateUrl) history.replaceState(null, "", `#${p.id}`);
    update(Player.state);
  }

  dialog.addEventListener("close", () => history.replaceState(null, "", location.pathname + location.search));
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });

  /* ---------- Events ---------- */

  document.addEventListener("click", (e) => {
    const open = e.target.closest("[data-open]");
    if (open) { e.preventDefault(); openPost(open.dataset.open); return; }

    const play = e.target.closest("[data-play]");
    if (play) {
      const p = findPost(play.dataset.play);
      if (p) toggle(postSource(p), [p.song], 0);
      return;
    }

    const row = e.target.closest("[data-recent]");
    if (row) { toggle("recent", recent, Number(row.dataset.recent)); return; }

    const chip = e.target.closest("[data-tag]");
    if (chip) {
      filter = chip.dataset.tag;
      shownCount = PAGE;
      $$("[data-tag]").forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
      renderPosts();
      return;
    }

    const copy = e.target.closest("[data-copy]");
    if (copy) {
      const url = `${location.origin}${location.pathname}#${copy.dataset.copy}`;
      (navigator.clipboard?.writeText(url) || Promise.reject())
        .then(() => toast("Link copied."), () => toast(url));
      return;
    }

    const ctl = e.target.closest(".recent .ctl");
    if (ctl) {
      const a = ctl.dataset.action;
      if (a === "play") ctx ? Player.play() : playFrom("recent", recent, 0);
      if (a === "pause") Player.pause();
      if (a === "next") next();
      if (a === "prev") prev();
    }
  });

  $("#loadMore").addEventListener("click", () => {
    const from = shownCount;
    shownCount += PAGE;
    renderPosts(from);
  });

  // Seek bar
  const seekEl = $(".recent [data-role='seek']");
  seekEl.addEventListener("input", () => {
    seeking = true;
    seekEl.style.setProperty("--p", `${seekEl.value / 10}%`);
    $(".recent [data-role='cur']").textContent = fmt((seekEl.value / 1000) * Player.state.duration);
  });
  seekEl.addEventListener("change", () => {
    seeking = false;
    Player.seek((seekEl.value / 1000) * Player.state.duration);
  });

  // Space = play/pause (when not typing or in the reader)
  document.addEventListener("keydown", (e) => {
    if (e.code !== "Space" || dialog.open) return;
    if (["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(e.target.tagName)) return;
    e.preventDefault();
    if (!ctx) playFrom("recent", recent, 0);
    else Player.state.isPaused ? Player.play() : Player.pause();
  });

  // Mobile nav
  const navToggle = $("#navToggle");
  const nav = $("#siteNav");
  navToggle.addEventListener("click", () => {
    const isOpen = navToggle.getAttribute("aria-expanded") !== "true";
    navToggle.setAttribute("aria-expanded", String(isOpen));
    nav.classList.toggle("is-open", isOpen);
  });
  $$("a", nav).forEach((a) => a.addEventListener("click", () => {
    navToggle.setAttribute("aria-expanded", "false");
    nav.classList.toggle("is-open", false);
  }));

  /* ---------- State -> UI ---------- */

  function update(s) {
    const playing = !!s.track && !s.isPaused;
    document.body.classList.toggle("is-playing", playing);

    // Every song button for a post
    $$("[data-play]").forEach((btn) => {
      const p = findPost(btn.dataset.play);
      const on = !!(p && ctx && ctx.source === postSource(p) && playing);
      btn.classList.toggle("is-on", on);
      btn.closest(".post-card, .hero-post")?.classList.toggle("is-playing", on);
      btn.querySelector("use")?.setAttribute("href", on ? "#i-pause" : "#i-play");
      const lbl = btn.querySelector(".lbl");
      if (lbl) lbl.textContent = on ? "Pause" : "Play the pairing";
      else if (p) btn.setAttribute("aria-label", `${on ? "Pause" : "Play"} ${p.song.name}`);
    });

    // Recently playing card
    const t = s.track || recent[0];
    if (t) {
      const npArt = $("#npArt");
      if (npArt.dataset.id !== t.id) {
        npArt.innerHTML = artHTML(t, t.name, artists(t));
        npArt.dataset.id = t.id;
      }
      $("#npName").textContent = t.name;
      $("#npArtist").textContent = artists(t);
    }
    $("#npPill").textContent = s.track ? (playing ? "Now playing" : "Paused") : "Press play";
    const fromPost = ctx && ctx.source.startsWith("post:") ? findPost(ctx.source.slice(5)) : null;
    $("#npFrom").textContent = fromPost ? `Paired with “${fromPost.title}”` : "";
    $(".recent").classList.toggle("is-playing", playing);

    $$("[data-recent]").forEach((row) => {
      const on = !!(ctx && ctx.source === "recent" && ctx.index === Number(row.dataset.recent));
      row.classList.toggle("is-current", on);
      row.classList.toggle("is-playing", on && playing);
      if (on) row.setAttribute("aria-current", "true"); else row.removeAttribute("aria-current");
    });

    // Progress
    const d = s.track ? s.duration : t?.durationMs || 0;
    seekEl.disabled = !s.track;
    if (!seeking) {
      const pct = d ? (s.position / d) * 1000 : 0;
      seekEl.value = pct;
      seekEl.style.setProperty("--p", `${pct / 10}%`);
      $(".recent [data-role='cur']").textContent = fmt(s.track ? s.position : 0);
    }
    $(".recent [data-role='dur']").textContent = fmt(d);
    $(".recent [data-action='play']").classList.toggle("is-on", playing);
    $(".recent [data-action='pause']").classList.toggle("is-on", !!s.track && s.isPaused);

    // Header ticker
    const label = s.track ? `${s.track.name} by ${artists(s.track)}` : "Tasting Notes";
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

  /* ---------- Go ---------- */

  renderHero();
  renderChips();
  renderRecent();
  renderPosts();
  const deep = location.hash.slice(1);
  if (deep && findPost(deep)) openPost(deep, { updateUrl: false });
})();
