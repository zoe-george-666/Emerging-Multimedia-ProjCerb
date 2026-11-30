/* =========================================================
   Pairings: interactive bits
   Every feature checks that its elements exist first, so this
   one file can load on all three pages.

   1. "Currently Playing" ticker (header, every page)
   2. Fade-in on scroll (every page)
   3. One FAQ open at a time (Rates page)
   4. Rate card buttons pre-fill the Tier (Rates page)
   5. Contact form check + thank-you (Rates page)
   ========================================================= */

// Lets the CSS know JavaScript is running (used by the fade-in)
document.documentElement.classList.add("js");

// Visitors who've asked their device for less motion get no animations
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;


/* ---------------------------------------------------------
   1. "CURRENTLY PLAYING" TICKER
   The header line types out the page name like a music display.
   Hovering a nav link previews it: "Up next: Rates".
   Screen readers get a plain, unchanging copy of the text instead.
   --------------------------------------------------------- */
const tickerLine = document.querySelector(".leftHeader p");

if (tickerLine && tickerLine.textContent.includes(":")) {
  // "Currently Playing: Rates" -> label "Currently Playing:" + name "Rates"
  const [labelWords, name] = tickerLine.textContent.split(":").map((part) => part.trim());
  const label = `${labelWords}:`;

  // Rebuild the line: a hidden copy for screen readers + the animated version
  tickerLine.textContent = "";
  const readerCopy = document.createElement("span");
  readerCopy.className = "visuallyHidden";
  readerCopy.textContent = `${label} ${name}`;

  const visual = document.createElement("span");
  visual.setAttribute("aria-hidden", "true");
  const labelEl = document.createElement("span");
  const nameEl = document.createElement("span");
  nameEl.className = "tickerText";
  visual.append(labelEl, " ", nameEl);
  tickerLine.append(readerCopy, visual);

  let typingTimer = null;

  // Types `text` into the name slot one letter at a time
  function show(newLabel, text) {
    clearInterval(typingTimer);       // stop any typing already in progress
    labelEl.textContent = newLabel;

    if (reduceMotion) {
      nameEl.textContent = text;
      return;
    }

    nameEl.textContent = "";
    nameEl.classList.add("isTyping"); // shows the blinking cursor
    let i = 0;
    typingTimer = setInterval(() => {
      i++;
      nameEl.textContent = text.slice(0, i);
      if (i >= text.length) {
        clearInterval(typingTimer);
        nameEl.classList.remove("isTyping");
      }
    }, 70);
  }

  show(label, name);

  // Nav previews (skip the link for the page you're already on)
  document.querySelectorAll(".rightHeader a:not([aria-current])").forEach((link) => {
    const preview = () => show("Up next:", link.textContent.trim());
    const restore = () => show(label, name);
    link.addEventListener("mouseenter", preview);
    link.addEventListener("focus", preview);
    link.addEventListener("mouseleave", restore);
    link.addEventListener("blur", restore);
  });
}


/* ---------------------------------------------------------
   2. FADE-IN ON SCROLL
   Glass cards and section headings fade up as they scroll into
   view. Anything already on screen at load is left alone, so
   nothing flickers.
   --------------------------------------------------------- */
const revealTargets = document.querySelectorAll("main .card, main section > h2");

if (!reduceMotion && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("isVisible");
        observer.unobserve(entry.target);   // only animate once
      }
    });
  }, { threshold: 0.15 });

  revealTargets.forEach((el) => {
    const alreadyOnScreen = el.getBoundingClientRect().top < window.innerHeight;
    if (alreadyOnScreen) return;
    el.classList.add("reveal");
    observer.observe(el);
  });
}


/* ---------------------------------------------------------
   3. ONE FAQ OPEN AT A TIME
   Opening a question closes the others in the same list.
   --------------------------------------------------------- */
document.querySelectorAll(".faq").forEach((faq) => {
  const questions = faq.querySelectorAll("details");
  questions.forEach((question) => {
    question.addEventListener("toggle", () => {
      if (!question.open) return;
      questions.forEach((other) => {
        if (other !== question) other.open = false;
      });
    });
  });
});


/* ---------------------------------------------------------
   4. RATE CARD BUTTONS PRE-FILL THE TIER
   Each button has data-tier="..." in the HTML. Clicking it picks
   that tier in the form's dropdown; the link itself still scrolls
   down to the form (#hire).
   --------------------------------------------------------- */
const tierSelect = document.querySelector("#tier");

document.querySelectorAll("[data-tier]").forEach((button) => {
  button.addEventListener("click", () => {
    if (!tierSelect) return;
    tierSelect.value = button.dataset.tier;

    // Brief pink flash so people notice it was filled in for them
    tierSelect.classList.remove("justFilled");
    void tierSelect.offsetWidth;            // restarts the animation if clicked twice
    tierSelect.classList.add("justFilled");
  });
});


/* ---------------------------------------------------------
   5. CONTACT FORM CHECK + THANK-YOU
   Checks name and email before sending, shows a message under
   any field that needs fixing, then swaps the form for a thank-you.

   Sending: while the form's action is "#", nothing is actually
   sent (it just shows the thank-you, for testing). Once you put
   a form service URL in action (e.g. Formspree), this sends the
   form there without leaving the page.
   --------------------------------------------------------- */
const form = document.querySelector(".contactMe form");

if (form) {
  const nameInput = form.querySelector("#name");
  const emailInput = form.querySelector("#email");

  // Show or clear the message under one field
  function setError(input, message) {
    const id = `${input.id}Error`;
    let note = document.getElementById(id);

    if (!message) {
      if (note) note.remove();
      input.removeAttribute("aria-invalid");
      input.removeAttribute("aria-describedby");
      return;
    }

    if (!note) {
      note = document.createElement("p");
      note.id = id;
      note.className = "fieldError";
      input.after(note);
    }
    note.textContent = message;
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", id);   // screen readers read the message with the field
  }

  function checkName() {
    const ok = nameInput.value.trim() !== "";
    setError(nameInput, ok ? "" : "Please add your name.");
    return ok;
  }

  function checkEmail() {
    const value = emailInput.value.trim();
    let message = "";
    if (value === "") message = "Please add your email so I can reply.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) message = "That email doesn't look quite right. Check for typos.";
    setError(emailInput, message);
    return message === "";
  }

  // Re-check a field as soon as someone fixes it
  nameInput.addEventListener("input", () => { if (nameInput.hasAttribute("aria-invalid")) checkName(); });
  emailInput.addEventListener("input", () => { if (emailInput.hasAttribute("aria-invalid")) checkEmail(); });

  function showThanks(firstName) {
    const thanks = document.createElement("div");
    thanks.className = "formThanks";
    thanks.setAttribute("role", "status");
    thanks.tabIndex = -1;

    const heading = document.createElement("p");
    heading.className = "formThanksTitle";
    heading.textContent = `Thanks, ${firstName}!`;   // textContent: never treats typed text as HTML

    const body = document.createElement("p");
    body.textContent = "Your note is in. I'll be in touch within two business days.";

    thanks.append(heading, body);
    form.replaceWith(thanks);
    thanks.focus();
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const nameOk = checkName();
    const emailOk = checkEmail();
    if (!nameOk || !emailOk) {
      (nameOk ? emailInput : nameInput).focus();   // jump to the first problem
      return;
    }

    const firstName = nameInput.value.trim().split(/\s+/)[0];
    const action = form.getAttribute("action");

    // No form service yet: just show the thank-you
    if (!action || action === "#") {
      showThanks(firstName);
      return;
    }

    // Form service connected: send it in the background
    const sendButton = form.querySelector('[type="submit"]');
    sendButton.disabled = true;
    sendButton.textContent = "Sending…";
    try {
      const response = await fetch(action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error(response.status);
      showThanks(firstName);
    } catch {
      sendButton.disabled = false;
      sendButton.textContent = "Send";
      let note = form.querySelector(".sendError");
      if (!note) {
        note = document.createElement("p");
        note.className = "fieldError sendError";
        note.setAttribute("role", "alert");   // read out straight away
        sendButton.before(note);
      }
      note.textContent = "Something went wrong sending that. Please try again, or use the Email link below.";
    }
  });
}
