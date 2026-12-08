// Builds the page from the GROUPS data in elements.js
const list = document.getElementById("list");
const chart = document.getElementById("chart");
const q = document.getElementById("q");
const hideOld = document.getElementById("hide-old");
const countEl = document.getElementById("count");
let activeGroup = null;

// Flatten the data into one array of objects
const items = [];
Object.entries(GROUPS).forEach(([group, rows]) => {
  rows.forEach(([tag, text, html, opts = {}]) => items.push({ group, tag, text, html, codeOnly: !!opts.code, old: !!opts.old, draw: !!opts.draw }));
});

const escapeHTML = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const slug = (s) => s.toLowerCase().replace(/[^a-z]+/g, "-");

// ---- Summary numbers
document.getElementById("s-total").textContent = items.length;
document.getElementById("s-groups").textContent = Object.keys(GROUPS).length;
document.getElementById("s-live").textContent = items.filter((i) => !i.codeOnly).length;
document.getElementById("s-old").textContent = items.filter((i) => i.old).length;
document.getElementById("total").textContent = items.length;

// ---- Bar chart of elements per category
const max = Math.max(...Object.values(GROUPS).map((r) => r.length));
Object.entries(GROUPS).forEach(([group, rows]) => {
  const bar = document.createElement("button");
  bar.className = "bar";
  bar.type = "button";
  bar.dataset.group = group;
  bar.innerHTML = `<span class="bar-label">${group}</span>
    <span class="bar-track"><span class="bar-fill" style="width:${(rows.length / max) * 100}%"></span></span>
    <span class="bar-value">${rows.length}</span>`;
  bar.addEventListener("click", () => {
    activeGroup = activeGroup === group ? null : group;
    render();
  });
  chart.appendChild(bar);
});

// ---- One card per element
function card(item) {
  const el = document.createElement("article");
  el.className = "card" + (item.old ? " is-old" : "");
  el.id = "el-" + item.tag;
  el.innerHTML = `
    <header class="card-head">
      <h3><code>&lt;${item.tag}&gt;</code></h3>
      <span class="chip chip-${slug(item.group)}">${item.group}</span>
      ${item.old ? '<span class="chip chip-old">obsolete</span>' : ""}
    </header>
    <p>${item.text}</p>
    <div class="demo">
      <div class="demo-label">Live example</div>
      <div class="preview"></div>
    </div>
    <div class="code-box">
      <button class="copy" type="button">Copy</button>
      <pre><code>${escapeHTML(item.html)}</code></pre>
    </div>
    <a class="mdn" href="https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/${item.tag.match(/^h[1-6]$/) ? "Heading_Elements" : item.tag}" target="_blank" rel="noopener">MDN page ↗</a>`;

  const preview = el.querySelector(".preview");
  if (item.codeOnly) {
    preview.innerHTML = `<em class="muted">${item.old ? "Obsolete – shown as code only." : "This element works in the page’s structure or needs extra files, so it is shown as code only."}</em>`;
  } else {
    preview.innerHTML = item.html;
    if (item.draw) drawCanvas(preview.querySelector("canvas"));
  }

  el.querySelector(".copy").addEventListener("click", async (e) => {
    try { await navigator.clipboard.writeText(item.html); e.target.textContent = "Copied"; }
    catch { e.target.textContent = "Select & copy"; }
    setTimeout(() => (e.target.textContent = "Copy"), 1800);
  });
  return el;
}

// Small bar chart for the <canvas> example
function drawCanvas(c) {
  if (!c) return;
  const ctx = c.getContext("2d");
  [18, 30, 24, 42, 36].forEach((v, i) => {
    ctx.fillStyle = i === 3 ? "#d97706" : "#4f46e5";
    ctx.fillRect(10 + i * 30, 50 - v, 20, v);
  });
}

// ---- Filtering
function render() {
  const term = q.value.trim().toLowerCase();
  list.innerHTML = "";
  let shown = 0;
  Object.keys(GROUPS).forEach((group) => {
    if (activeGroup && activeGroup !== group) return;
    const rows = items.filter((i) => i.group === group)
      .filter((i) => !(hideOld.checked && i.old))
      .filter((i) => !term || i.tag.includes(term) || i.text.toLowerCase().includes(term));
    if (!rows.length) return;
    const section = document.createElement("section");
    section.className = "group";
    section.innerHTML = `<h2 class="group-title">${group} <span>${rows.length}</span></h2>`;
    const grid = document.createElement("div");
    grid.className = "grid";
    rows.forEach((r) => grid.appendChild(card(r)));
    section.appendChild(grid);
    list.appendChild(section);
    shown += rows.length;
  });
  countEl.textContent = `Showing ${shown} of ${items.length} elements` + (activeGroup ? ` in “${activeGroup}”` : "");
  chart.querySelectorAll(".bar").forEach((b) => b.classList.toggle("is-active", b.dataset.group === activeGroup));
  if (!shown) list.innerHTML = '<p class="empty">No element matches your search.</p>';
}

q.addEventListener("input", render);
hideOld.addEventListener("change", render);
document.getElementById("reset").addEventListener("click", () => {
  q.value = ""; hideOld.checked = false; activeGroup = null; render();
});
render();

// Demo forms should not reload the page when their buttons are clicked
list.addEventListener("submit", (e) => {
  if (e.target.getAttribute("method") !== "dialog") e.preventDefault();
});
