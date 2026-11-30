/* ==========================================================================
   Player engine
   - Tracks with a Spotify `uri` play through the Spotify iFrame API
     (full songs if the visitor is logged in to Spotify, 30s previews if not).
   - Tracks without a `uri` (placeholder data) use a simulated clock so the
     whole UI still works before Spotify data is pulled in.
   ========================================================================== */

window.Player = (() => {
  const state = {
    track: null,
    mode: "idle",        // "idle" | "spotify" | "demo"
    isPaused: true,
    position: 0,         // ms
    duration: 0,         // ms
  };

  const changeListeners = new Set();
  const endListeners = new Set();
  const noticeListeners = new Set();

  let controller = null;       // Spotify EmbedController
  let iframeApi = null;
  let pendingTrack = null;     // waiting on the Spotify embed to be ready
  let pendingAutoplay = false;
  let endedFired = false;
  let lastPos = 0;
  let demoLast = 0;
  let apiTimeout = null;

  const emit = () => changeListeners.forEach((fn) => fn({ ...state }));
  const notice = (msg) => noticeListeners.forEach((fn) => fn(msg));

  function fireEnded() {
    if (endedFired) return;
    endedFired = true;
    endListeners.forEach((fn) => fn());
  }

  /* ---------- Spotify iFrame API ---------- */

  window.onSpotifyIframeApiReady = (IFrameAPI) => {
    iframeApi = IFrameAPI;
    clearTimeout(apiTimeout);
    // Only spin up an embed if there is something real to play.
    const firstUri = pendingTrack?.uri || findFirstUri();
    if (firstUri) createController(firstUri);
  };

  function findFirstUri() {
    const d = window.ATOB_DATA || {};
    for (const p of d.playlists || []) for (const t of p.tracks || []) if (t.uri) return t.uri;
    for (const t of d.featured || []) if (t.uri) return t.uri;
    return null;
  }

  function createController(uri) {
    const el = document.getElementById("spotifyEmbed");
    if (!el || !iframeApi) return;
    iframeApi.createController(el, { uri, width: "100%", height: 80 }, (c) => {
      controller = c;

      c.addListener("playback_update", (e) => {
        if (state.mode !== "spotify") return;
        const { isPaused, position, duration } = e.data;
        if (!isPaused) document.body.classList.remove("embed-nudge");
        state.isPaused = isPaused;
        state.position = position;
        if (duration) state.duration = duration;

        // End-of-track detection: either we reach the end, or the embed
        // pauses and snaps back to 0 right after being near the end.
        const nearEnd = state.duration && position >= state.duration - 300;
        const snappedBack = isPaused && position === 0 && state.duration && lastPos >= state.duration - 1500;
        lastPos = position;
        emit();
        if (nearEnd || snappedBack) fireEnded();
      });

      if (pendingTrack) {
        const t = pendingTrack, ap = pendingAutoplay;
        pendingTrack = null;
        startSpotify(t, ap);
      }
    });
  }

  function startSpotify(track, autoplay) {
    state.mode = "spotify";
    // The Spotify player docks in the corner once something real is playing.
    document.body.classList.add("has-embed");
    controller.loadUri(track.uri);
    if (autoplay) {
      controller.play();
      // loadUri is async inside the embed; nudge play once more if needed.
      setTimeout(() => { if (state.track === track && state.isPaused) controller.play(); }, 700);
      // Still silent? The browser blocked autoplay: ask for one tap on Spotify's own button.
      setTimeout(() => {
        if (state.track === track && state.isPaused) {
          document.body.classList.add("embed-nudge");
          notice("Your browser blocked autoplay. Tap play on the Spotify player in the corner once, then our controls take over.");
        }
      }, 2500);
    }
  }

  /* ---------- Demo clock (placeholder tracks) ---------- */

  setInterval(() => {
    if (state.mode !== "demo" || state.isPaused) return;
    const now = performance.now();
    state.position = Math.min(state.duration, state.position + (now - demoLast));
    demoLast = now;
    emit();
    if (state.position >= state.duration) {
      state.isPaused = true;
      emit();
      fireEnded();
    }
  }, 200);

  function startDemo(track, autoplay) {
    if (controller && state.mode === "spotify") controller.pause();
    state.mode = "demo";
    state.isPaused = !autoplay;
    demoLast = performance.now();
    emit();
  }

  /* ---------- Public API ---------- */

  function load(track, autoplay = true) {
    if (!track) return;
    if (location.protocol === "file:") {
      notice("Spotify can't play from a file opened directly. Open the site with Live Server instead.");
    }
    state.track = track;
    state.position = 0;
    state.duration = track.durationMs || 0;
    state.isPaused = true;
    endedFired = false;
    lastPos = 0;

    if (track.uri) {
      if (controller) {
        startSpotify(track, autoplay);
      } else {
        // Embed not ready yet: queue it, and create one if the API is loaded.
        pendingTrack = track;
        pendingAutoplay = autoplay;
        state.mode = "spotify";
        if (iframeApi) createController(track.uri);
        clearTimeout(apiTimeout);
        apiTimeout = setTimeout(() => {
          if (!controller && pendingTrack === track) {
            pendingTrack = null;
            notice("Couldn't reach Spotify, so this is simulated playback.");
            startDemo(track, autoplay);
          }
        }, 6000);
      }
    } else {
      notice("Preview mode: placeholder tracks with simulated playback.");
      startDemo(track, autoplay);
    }
    emit();
  }

  function play() {
    if (!state.track) return;
    if (state.mode === "spotify" && controller) {
      state.position > 0 ? controller.resume() : controller.play();
    }
    if (state.mode === "demo") {
      if (state.position >= state.duration) state.position = 0;
      state.isPaused = false;
      demoLast = performance.now();
      endedFired = false;
      emit();
    }
  }

  function pause() {
    if (state.mode === "spotify" && controller) controller.pause();
    if (state.mode === "demo") { state.isPaused = true; emit(); }
  }

  function seek(ms) {
    if (!state.track) return;
    ms = Math.max(0, Math.min(ms, state.duration || 0));
    endedFired = false;
    if (state.mode === "spotify" && controller) controller.seek(ms / 1000);
    state.position = ms;
    demoLast = performance.now();
    emit();
  }

  return {
    get state() { return { ...state }; },
    load, play, pause, seek,
    onChange: (fn) => changeListeners.add(fn),
    onEnded: (fn) => endListeners.add(fn),
    onNotice: (fn) => noticeListeners.add(fn),
  };
})();
