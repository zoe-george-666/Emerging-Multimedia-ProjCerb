/* ==========================================================================
   Rates page
   - Mobile nav
   - Tier buttons pre-fill the form and scroll to it (also ?tier=night in the URL)
   - Form: inline validation, autosaved draft, simulated send
   ========================================================================== */

(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const DRAFT_KEY = "atob-hire-draft";

  /* ---------- Toast ---------- */
  const toastEl = $("#toast");
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 4200);
  }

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
    nav.classList.remove("is-open");
  }));

  /* ---------- Form ---------- */
  const form = $("#hireForm");
  const done = $("#formDone");
  const sendBtn = $("#sendBtn");
  const tierSelect = $("#fTier");

  const messages = {
    name: "What should I call you?",
    email: "I need an email to reply to.",
    emailFormat: "That email doesn't look quite right.",
    message: "Tell me a little about the space.",
  };

  function setTier(value, { scroll = true } = {}) {
    if (![...tierSelect.options].some((o) => o.value === value)) return;
    tierSelect.value = value;
    saveDraft();
    tierSelect.classList.remove("is-flash");
    void tierSelect.offsetWidth; // restart the flash animation
    tierSelect.classList.add("is-flash");
    if (scroll) {
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      $("#hire").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
      setTimeout(() => $("#fName").focus({ preventScroll: true }), reduce ? 0 : 600);
    }
  }

  $$("[data-tier]").forEach((btn) =>
    btn.addEventListener("click", () => {
      setTier(btn.dataset.tier);
      toast(`${btn.closest(".tier").querySelector("h2").textContent} picked. Tell me about your space.`);
    })
  );

  function validateField(el) {
    const field = el.closest(".field");
    const err = $(".field-error", field);
    let msg = "";
    if (el.validity.valueMissing) msg = messages[el.name] || "Required.";
    else if (el.validity.typeMismatch) msg = messages.emailFormat;
    field.classList.toggle("is-invalid", !!msg);
    el.setAttribute("aria-invalid", msg ? "true" : "false");
    err.textContent = msg;
    return !msg;
  }

  const required = $$("[required]", form);
  required.forEach((el) => {
    el.addEventListener("blur", () => { if (el.value) validateField(el); });
    el.addEventListener("input", () => {
      if (el.closest(".field").classList.contains("is-invalid")) validateField(el);
    });
  });

  /* Draft autosave, so a half-written message survives a refresh */
  function saveDraft() {
    try {
      const data = Object.fromEntries(new FormData(form));
      localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
    } catch (_) { /* storage unavailable: skip */ }
  }
  function loadDraft() {
    try {
      const data = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (!data) return;
      Object.entries(data).forEach(([k, v]) => { if (form.elements[k] && v) form.elements[k].value = v; });
    } catch (_) { /* ignore bad drafts */ }
  }
  form.addEventListener("input", saveDraft);
  form.addEventListener("change", saveDraft);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const results = required.map(validateField);
    const firstBad = required[results.indexOf(false)];
    if (firstBad) { firstBad.focus(); return; }

    // Simulated send. Swap this for a real form service (e.g. Formspree) when ready.
    sendBtn.disabled = true;
    sendBtn.textContent = "Sending…";
    setTimeout(() => {
      try { localStorage.removeItem(DRAFT_KEY); } catch (_) {}
      form.hidden = true;
      done.hidden = false;
      done.focus();
      toast("Message sent. Talk soon!");
      sendBtn.disabled = false;
      sendBtn.textContent = "Send";
    }, 900);
  });

  $("#sendAnother").addEventListener("click", () => {
    form.reset();
    $$(".field", form).forEach((f) => f.classList.remove("is-invalid"));
    $$(".field-error", form).forEach((e) => (e.textContent = ""));
    done.hidden = true;
    form.hidden = false;
    $("#fName").focus();
  });

  /* ---------- Go ---------- */
  loadDraft();
  const urlTier = new URLSearchParams(location.search).get("tier");
  if (urlTier) setTier(urlTier);
})();
