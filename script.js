// ===== Theme toggle (remembers the choice) =====
const root = document.documentElement;
const themeBtn = document.querySelector(".theme-btn");
if (!root.dataset.theme) {
  root.dataset.theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
themeBtn.addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  try { localStorage.setItem("hma-theme", root.dataset.theme); } catch (e) {}
});

// ===== Mobile menu =====
const menuBtn = document.querySelector(".menu-btn");
const menu = document.getElementById("menu");
menuBtn.addEventListener("click", () => {
  const open = menu.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", open);
});
menu.addEventListener("click", (e) => {
  if (e.target.tagName === "A") { menu.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }
});

// ===== Highlight the current section in the nav =====
const links = [...menu.querySelectorAll("a")];
const spy = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (en.isIntersecting) {
      links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id));
    }
  });
}, { rootMargin: "-45% 0px -50% 0px" });
links.forEach((a) => { const s = document.querySelector(a.getAttribute("href")); if (s) spy.observe(s); });

// ===== Reveal sections + animate the skills chart =====
const reveal = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add("in", "show"); reveal.unobserve(en.target); }
  });
}, { threshold: 0.15 });
document.querySelectorAll(".section .wrap, .chart").forEach((el) => {
  if (!el.classList.contains("chart")) el.classList.add("reveal");
  reveal.observe(el);
});

// ===== Certificate viewer =====
const viewer = document.getElementById("viewer");
const viewerImg = viewer.querySelector("img");
document.querySelectorAll(".cert-open").forEach((btn) => {
  btn.addEventListener("click", () => {
    viewerImg.src = btn.dataset.full;
    viewerImg.alt = btn.dataset.title;
    viewer.querySelector("#viewer-title").textContent = btn.dataset.title;
    viewer.showModal();
  });
});
viewer.querySelector(".close").addEventListener("click", () => viewer.close());
viewer.addEventListener("click", (e) => { if (e.target === viewer) viewer.close(); });

// ===== Contact form → opens the visitor's email app (no server needed) =====
const form = document.getElementById("contact-form");
const status = form.querySelector(".form-status");
form.addEventListener("submit", (e) => {
  e.preventDefault();
  let ok = true;
  form.querySelectorAll("input, textarea").forEach((f) => {
    const valid = f.checkValidity();
    f.setAttribute("aria-invalid", !valid);
    if (!valid) ok = false;
  });
  if (!ok) {
    status.textContent = "Please fill in every field (message: at least 10 characters, valid email).";
    status.className = "form-status error";
    return;
  }
  const d = new FormData(form);
  const subject = encodeURIComponent("Message from " + d.get("name") + " (profile site)");
  const body = encodeURIComponent(d.get("message") + "\n\n– " + d.get("name") + " <" + d.get("email") + ">");
  window.location.href = "mailto:hashirmashraf123@gmail.com?subject=" + subject + "&body=" + body;
  status.textContent = "Your email app should open now. Thank you!";
  status.className = "form-status ok";
});
