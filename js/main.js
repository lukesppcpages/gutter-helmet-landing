/* Lead form
   The live deals page posts Gravity Forms form 1 to https://gutterhelmetdeals.com/
   Fields: input_1 first, input_3 last, input_4 email, input_5 phone,
   input_6.5 ZIP, input_7 message, input_11 TrustedForm certificate.
   That post needs a fresh WordPress nonce. This preview does not send leads.
   Set CONNECTED only after a real, approved destination is wired. */
const CONNECTED = false;

const SUCCESS_COPY = CONNECTED
  ? {
      title: "You’re all set",
      body: "We’ve received your request and a Gutter Helmet representative will be in touch shortly.",
    }
  : {
      title: "Your details check out",
      body: "This preview is not connected to Gutter Helmet’s lead system yet, so a representative has not been notified.",
    };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function digits(value) {
  return String(value || "").replace(/\D/g, "");
}

function phoneDigits(value) {
  const raw = digits(value);
  if (raw.length === 11 && raw.startsWith("1")) return raw.slice(1);
  return raw;
}

function fieldError(form, name) {
  return form.querySelector(`[data-error-for="${name}"]`);
}

function clearErrors(form) {
  form.querySelectorAll("[aria-invalid='true']").forEach((el) => {
    el.removeAttribute("aria-invalid");
  });
  form.querySelectorAll(".error").forEach((el) => {
    el.textContent = "";
  });
  const summary = form.querySelector(".form-summary");
  if (summary) {
    summary.hidden = true;
    summary.textContent = "";
  }
}

function showErrors(form, errors) {
  const names = Object.keys(errors);
  names.forEach((name) => {
    const input = form.elements[name];
    const slot = fieldError(form, name);
    if (input) input.setAttribute("aria-invalid", "true");
    if (slot) slot.textContent = errors[name];
  });
  const summary = form.querySelector(".form-summary");
  if (summary) {
    summary.hidden = false;
    summary.textContent =
      names.length === 1
        ? "Please fix the highlighted field."
        : `Please fix ${names.length} highlighted fields.`;
  }
  const first = form.elements[names[0]];
  if (first && typeof first.focus === "function") first.focus();
}

function validate(form) {
  const errors = {};
  const first = form.elements.first_name.value.trim();
  const last = form.elements.last_name.value.trim();
  const email = form.elements.email.value.trim();
  const phone = phoneDigits(form.elements.phone.value);
  const zip = form.elements.zip.value.trim();
  const message = form.elements.message.value.trim();

  if (!first) errors.first_name = "Enter your first name.";
  if (!last) errors.last_name = "Enter your last name.";
  if (!EMAIL_RE.test(email)) errors.email = "Enter a valid email address.";
  if (phone.length !== 10) errors.phone = "Enter a 10-digit phone number.";
  if (!/^\d{5}$/.test(zip)) errors.zip = "Enter a 5-digit ZIP code.";
  if (message.length > 1000) errors.message = "Keep the note under 1,000 characters.";

  return { errors, honeypot: form.elements.company.value.trim() };
}

function showSuccess(form) {
  form.querySelectorAll("[data-hide-on-success]").forEach((el) => {
    el.hidden = true;
  });
  const success = form.querySelector(".form-success");
  success.hidden = false;
  success.querySelector("h3").textContent = SUCCESS_COPY.title;
  success.querySelector("p").textContent = SUCCESS_COPY.body;
  success.focus();
}

document.querySelectorAll(".lead-form").forEach((form) => {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    clearErrors(form);
    const { errors, honeypot } = validate(form);
    if (Object.keys(errors).length) {
      showErrors(form, errors);
      return;
    }
    if (honeypot) {
      showSuccess(form);
      return;
    }
    showSuccess(form);
  });
});

const dialog = document.querySelector("#player");
const frame = document.querySelector("#player-frame");
let lastOpener = null;

function embedUrl(provider, id) {
  if (provider === "youtube") {
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
  }
  return `https://player.vimeo.com/video/${encodeURIComponent(id)}?autoplay=1`;
}

document.querySelectorAll("[data-video-id]").forEach((button) => {
  button.addEventListener("click", () => {
    const provider = button.getAttribute("data-provider");
    const id = button.getAttribute("data-video-id");
    frame.innerHTML = "";
    const iframe = document.createElement("iframe");
    iframe.src = embedUrl(provider, id);
    iframe.title = button.getAttribute("data-video-title") || "Video";
    iframe.allow = "autoplay; fullscreen; picture-in-picture";
    iframe.allowFullscreen = true;
    frame.appendChild(iframe);
    lastOpener = button;
    dialog.showModal();
  });
});

function closePlayer() {
  if (dialog.open) dialog.close();
}

dialog.addEventListener("close", () => {
  frame.innerHTML = "";
  if (lastOpener) lastOpener.focus();
});

dialog.querySelector(".player-close").addEventListener("click", closePlayer);

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) closePlayer();
});

const dock = document.querySelector(".dock");
const forms = document.querySelectorAll(".lead-form");
if (dock && forms.length && "IntersectionObserver" in window) {
  const visibleForms = new Set();
  const syncDock = () => {
    const formFocused = Boolean(document.activeElement && document.activeElement.closest(".lead-form"));
    dock.classList.toggle("is-hidden", visibleForms.size > 0 || formFocused);
  };
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) visibleForms.add(entry.target);
        else visibleForms.delete(entry.target);
      });
      syncDock();
    },
    { threshold: 0, rootMargin: "0px" }
  );
  forms.forEach((form) => observer.observe(form));
  document.addEventListener("focusin", syncDock);
  document.addEventListener("focusout", () => {
    window.setTimeout(syncDock, 0);
  });
} else if (dock) {
  dock.classList.remove("is-hidden");
}
