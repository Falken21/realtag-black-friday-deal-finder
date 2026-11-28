// RealTag: a Black Friday deal finder whose every price was checked. Hash routes:
//
//   #/            the board: search, filters by category, store and discount, sorting, the verdicts
//   #/deal/<id>   one deal: its verdict reasoning, its cross-store comparison and its check record
//
// The deals live in data.js and the rendering in views.js, so the page works from its own files
// with no network request. window.__shotReady is false while a view renders and true once it is
// on screen, so a screenshot script knows when to capture.

import { deals, sources } from "./data.js";
import { dealCard, dealPage, gapsPanel, groupIndex, methodSection, verdictOf } from "./views.js";

const groups = groupIndex(deals);
const app = document.getElementById("app");

const state = {
  q: "",
  category: "All",
  store: "All",
  band: "all", // all | 50 | 40 | 28 | 15 — minimum discount percent
  verdict: "all", // all | true | strong | fair | thin
  sort: "pct", // pct | saved | priceAsc | priceDesc | checked
};

const categories = ["All", ...new Set(deals.map(d => d.category))];
const stores = ["All", ...new Set(deals.map(d => d.store))];

function matches(d) {
  if (state.category !== "All" && d.category !== state.category) return false;
  if (state.store !== "All" && d.store !== state.store) return false;
  const v = verdictOf(d, groups);
  if (state.band !== "all" && v.pct < Number(state.band)) return false;
  if (state.verdict !== "all" && v.level !== state.verdict) return false;
  if (state.q) {
    const hay = `${d.title} ${d.store} ${d.category}`.toLowerCase();
    if (!hay.includes(state.q.toLowerCase())) return false;
  }
  return true;
}

function sortDeals(list) {
  const by = {
    pct: (a, b) => verdictOf(b, groups).pct - verdictOf(a, groups).pct,
    saved: (a, b) => (b.was - b.price) - (a.was - a.price),
    priceAsc: (a, b) => a.price - b.price,
    priceDesc: (a, b) => b.price - a.price,
    checked: (a, b) => b.checked.localeCompare(a.checked),
  }[state.sort];
  return [...list].sort(by);
}

function controlsHtml() {
  return `
  <section class="controls" aria-label="Search and filters">
    <label class="search">
      <span class="sr-only">Search deals</span>
      <input id="q" type="search" placeholder="Search a product, store or category…" value="${state.q.replace(/"/g, "&quot;")}">
    </label>
    <div class="chip-row" role="group" aria-label="Category">
      ${categories.map(c => `<button class="chip ${state.category === c ? "on" : ""}" data-cat="${c}">${c}</button>`).join("")}
    </div>
    <div class="filter-row">
      <label>Store
        <select id="store">
          ${stores.map(s => `<option ${state.store === s ? "selected" : ""}>${s}</option>`).join("")}
        </select>
      </label>
      <label>Discount
        <select id="band">
          <option value="all" ${state.band === "all" ? "selected" : ""}>Any discount</option>
          <option value="50" ${state.band === "50" ? "selected" : ""}>50% off or more</option>
          <option value="40" ${state.band === "40" ? "selected" : ""}>40% off or more</option>
          <option value="28" ${state.band === "28" ? "selected" : ""}>28% off or more</option>
          <option value="15" ${state.band === "15" ? "selected" : ""}>15% off or more</option>
        </select>
      </label>
      <label>Verdict
        <select id="verdict">
          <option value="all" ${state.verdict === "all" ? "selected" : ""}>Any verdict</option>
          <option value="true" ${state.verdict === "true" ? "selected" : ""}>True deals only</option>
          <option value="strong" ${state.verdict === "strong" ? "selected" : ""}>Strong</option>
          <option value="fair" ${state.verdict === "fair" ? "selected" : ""}>Fair</option>
          <option value="thin" ${state.verdict === "thin" ? "selected" : ""}>Thin (show me the weak ones)</option>
        </select>
      </label>
      <label>Sort
        <select id="sort">
          <option value="pct" ${state.sort === "pct" ? "selected" : ""}>Biggest % off</option>
          <option value="saved" ${state.sort === "saved" ? "selected" : ""}>Biggest $ saved</option>
          <option value="priceAsc" ${state.sort === "priceAsc" ? "selected" : ""}>Price, low to high</option>
          <option value="priceDesc" ${state.sort === "priceDesc" ? "selected" : ""}>Price, high to low</option>
          <option value="checked" ${state.sort === "checked" ? "selected" : ""}>Most recently checked</option>
        </select>
      </label>
    </div>
  </section>`;
}

function statsHtml(list) {
  const totalSaved = list.reduce((s, d) => s + (d.was - d.price), 0);
  const trueCount = list.filter(d => verdictOf(d, groups).level === "true").length;
  return `<p class="stats" role="status">${list.length} of ${deals.length} deals shown · ${trueCount} true deals · ${Math.round(totalSaved).toLocaleString("en-US")} dollars of tracked savings on this page</p>`;
}

function homeView() {
  const list = sortDeals(deals.filter(matches));
  app.innerHTML = `
    ${controlsHtml()}
    ${statsHtml(list)}
    ${state.q || state.category !== "All" || state.store !== "All" || state.band !== "all" || state.verdict !== "all" ? "" : gapsPanel(deals, groups)}
    ${list.length ? `<section class="grid">${list.map(d => dealCard(d, groups)).join("")}</section>`
      : `<p class="empty">No deal matches those filters. Loosen one — or enjoy the rare sight of a deal finder admitting it has nothing to sell you.</p>`}
    ${methodSection(sources)}`;
  wireControls();
}

function wireControls() {
  const q = document.getElementById("q");
  q.addEventListener("input", () => {
    state.q = q.value;
    const pos = q.selectionStart;
    homeView();
    const q2 = document.getElementById("q");
    q2.focus();
    q2.setSelectionRange(pos, pos);
  });
  document.querySelectorAll("[data-cat]").forEach(btn =>
    btn.addEventListener("click", () => { state.category = btn.dataset.cat; homeView(); }));
  document.getElementById("store").addEventListener("change", e => { state.store = e.target.value; homeView(); });
  document.getElementById("band").addEventListener("change", e => { state.band = e.target.value; homeView(); });
  document.getElementById("verdict").addEventListener("change", e => { state.verdict = e.target.value; homeView(); });
  document.getElementById("sort").addEventListener("change", e => { state.sort = e.target.value; homeView(); });
}

function render() {
  window.__shotReady = false;
  const hash = location.hash || "#/";
  const m = hash.match(/^#\/deal\/(.+)$/);
  if (m) {
    const d = deals.find(x => x.id === m[1]);
    app.innerHTML = d ? dealPage(d, groups) : `<p class="empty">That deal is not on the board. <a href="#/">Back to all deals</a></p>`;
    window.scrollTo(0, 0);
  } else {
    homeView();
  }
  requestAnimationFrame(() => { window.__shotReady = true; });
}

window.addEventListener("hashchange", render);
render();
