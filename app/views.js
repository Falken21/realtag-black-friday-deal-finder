// RealTag's rendering: the deal grid, the deal page, the cross-store comparison and the verdict
// engine. Pure functions of the data in data.js — the site needs no network and no build step.
//
// The verdict is the site's promise kept mechanically, not by adjectives:
//   TRUE DEAL  40% or more off the usual price
//   STRONG     28–39% off
//   FAIR       15–27% off
//   THIN       under 15% off — the tag is real but the saving is small, and the card says so
// On top of the percentage, two cross-store signals: a deal that is the cheapest tracked price
// for its product is badged LOWEST HERE, and one a rival store undercuts is badged with the gap,
// so a shopper never pays $21 extra for the same earbuds by picking the wrong store.

export function money(n) {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
}

export function discountPct(d) {
  return Math.round((1 - d.price / d.was) * 100);
}

export function saved(d) {
  return Math.round((d.was - d.price) * 100) / 100;
}

export function checkedLabel(iso) {
  const dt = new Date(iso);
  const day = dt.getUTCDate();
  const mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][dt.getUTCMonth()];
  const hh = String(dt.getUTCHours()).padStart(2, "0");
  const mm = String(dt.getUTCMinutes()).padStart(2, "0");
  return `${day} ${mon} 2026, ${hh}:${mm} UTC`;
}

// groupIndex: for each cross-store group, the deals in it, cheapest first.
export function groupIndex(deals) {
  const idx = new Map();
  for (const d of deals) {
    if (!d.group) continue;
    if (!idx.has(d.group)) idx.set(d.group, []);
    idx.get(d.group).push(d);
  }
  for (const list of idx.values()) list.sort((a, b) => a.price - b.price);
  return idx;
}

export function verdictOf(d, groups) {
  const pct = discountPct(d);
  let level, label;
  if (pct >= 40) { level = "true"; label = "TRUE DEAL"; }
  else if (pct >= 28) { level = "strong"; label = "STRONG"; }
  else if (pct >= 15) { level = "fair"; label = "FAIR"; }
  else { level = "thin"; label = "THIN"; }

  const badges = [];
  if (d.low) badges.push({ kind: "low", text: "ALL-TIME LOW" });
  const g = d.group ? groups.get(d.group) : null;
  if (g && g.length > 1) {
    const cheapest = g[0];
    if (cheapest.id === d.id) badges.push({ kind: "best", text: "LOWEST HERE" });
    else badges.push({ kind: "gap", text: `${money(d.price - cheapest.price)} MORE THAN ${cheapest.store.toUpperCase()}` });
  }
  return { level, label, pct, badges };
}

export function verdictReason(d, groups) {
  const v = verdictOf(d, groups);
  const bits = [`${money(saved(d))} off the usual ${money(d.was)} — ${v.pct}% — at ${d.store}.`];
  if (d.low) bits.push("A tracked source flags this as the product's lowest price yet.");
  const g = d.group ? groups.get(d.group) : null;
  if (g && g.length > 1) {
    const cheapest = g[0];
    if (cheapest.id === d.id) bits.push(`Cheapest of the ${g.length} stores tracked for this product.`);
    else bits.push(`${cheapest.store} sells the same product for ${money(cheapest.price)} — ${money(d.price - cheapest.price)} less. The discount is real; the store is the expensive choice.`);
  }
  if (v.level === "thin") bits.push("Under 15% off: a genuine tag, but nobody should rush for it.");
  if (v.level === "fair") bits.push("A fair sale price — worth it if you wanted the product anyway, not a doorbuster.");
  if (v.level === "true") bits.push("Forty percent or more off the usual price is where Black Friday tags earn their name.");
  return bits.join(" ");
}

function badgeHtml(b) {
  return `<span class="badge badge-${b.kind}">${b.text}</span>`;
}

export function dealCard(d, groups) {
  const v = verdictOf(d, groups);
  return `
  <article class="card verdict-${v.level}">
    <div class="card-top">
      <span class="card-cat">${d.category}</span>
      <span class="verdict-pill pill-${v.level}">${v.label} · −${v.pct}%</span>
    </div>
    <h3 class="card-title"><a href="#/deal/${d.id}">${d.title}</a></h3>
    <div class="card-price">
      <span class="price-now">${money(d.price)}</span>
      <span class="price-was">${money(d.was)}</span>
      <span class="price-save">save ${money(saved(d))}</span>
    </div>
    <div class="card-store">at <strong>${d.store}</strong></div>
    ${v.badges.length ? `<div class="card-badges">${v.badges.map(badgeHtml).join("")}</div>` : ""}
    <p class="card-note">${d.note}</p>
    <div class="card-meta">Checked ${checkedLabel(d.checked)} · ${d.source}</div>
    <div class="card-actions">
      <a class="btn btn-store" href="${d.url}" target="_blank" rel="noopener">See it at ${d.store}</a>
      <a class="btn btn-ghost" href="#/deal/${d.id}">Why this verdict</a>
    </div>
  </article>`;
}

export function gapsPanel(deals, groups) {
  const rows = [];
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const cheap = list[0];
    const dear = list[list.length - 1];
    const gap = Math.round((dear.price - cheap.price) * 100) / 100;
    rows.push({ title: cheap.title, cheap, dear, gap, stores: list.length });
  }
  rows.sort((a, b) => b.gap - a.gap);
  if (!rows.length) return "";
  return `
  <section class="gaps" aria-label="Same product, different prices">
    <h2>Same product, different prices</h2>
    <p class="gaps-sub">The same item tracked at more than one store. Picking the right store is a saving no coupon gives you.</p>
    <div class="gaps-grid">
      ${rows.map(r => `
        <a class="gap-card" href="#/deal/${r.cheap.id}">
          <span class="gap-title">${r.title}</span>
          <span class="gap-line"><strong>${money(r.cheap.price)}</strong> at ${r.cheap.store} · <strong>${money(r.dear.price)}</strong> at ${r.dear.store}</span>
          <span class="gap-amount">${r.gap > 0 ? `a ${money(r.gap)} gap across ${r.stores} stores` : `same price at all ${r.stores} stores — buy wherever is convenient`}</span>
        </a>`).join("")}
    </div>
  </section>`;
}

export function dealPage(d, groups) {
  const v = verdictOf(d, groups);
  const g = d.group ? groups.get(d.group) : null;
  const compare = g && g.length > 1 ? `
    <section class="compare">
      <h2>Same product at ${g.length} tracked stores</h2>
      <table class="compare-table">
        <thead><tr><th>Store</th><th>Sale price</th><th>Usual</th><th>Off</th><th></th></tr></thead>
        <tbody>
          ${g.map(o => `
            <tr class="${o.id === d.id ? "is-this" : ""}">
              <td>${o.store}${o.id === d.id ? " (this page)" : ""}</td>
              <td><strong>${money(o.price)}</strong></td>
              <td>${money(o.was)}</td>
              <td>−${discountPct(o)}%</td>
              <td>${o.price > g[0].price ? `${money(o.price - g[0].price)} more than ${g[0].store}` : "cheapest tracked"}</td>
            </tr>`).join("")}
        </tbody>
      </table>
    </section>` : "";

  return `
  <article class="deal-page verdict-${v.level}">
    <a class="back" href="#/">← All deals</a>
    <div class="card-top">
      <span class="card-cat">${d.category}</span>
      <span class="verdict-pill pill-${v.level}">${v.label} · −${v.pct}%</span>
    </div>
    <h1>${d.title}</h1>
    <div class="deal-price">
      <span class="price-now big">${money(d.price)}</span>
      <span class="price-was">${money(d.was)}</span>
      <span class="price-save">you save ${money(saved(d))}</span>
    </div>
    <div class="card-store">Sold by <strong>${d.store}</strong></div>
    ${v.badges.length ? `<div class="card-badges">${v.badges.map(badgeHtml).join("")}</div>` : ""}
    <section class="verdict-box">
      <h2>Is it really a deal?</h2>
      <p>${verdictReason(d, groups)}</p>
      <p class="deal-note">${d.note}</p>
    </section>
    ${compare}
    <section class="facts">
      <h2>The check</h2>
      <dl>
        <dt>Sale price</dt><dd>${money(d.price)}</dd>
        <dt>Usual price</dt><dd>${money(d.was)}</dd>
        <dt>Discount</dt><dd>${v.pct}% (${money(saved(d))})</dd>
        <dt>Store</dt><dd>${d.store}</dd>
        <dt>Price checked</dt><dd>${checkedLabel(d.checked)}</dd>
        <dt>Read from</dt><dd>${d.source}</dd>
      </dl>
      <a class="btn btn-store big-btn" href="${d.url}" target="_blank" rel="noopener">See it at ${d.store}</a>
      <p class="fineprint">Stores change prices without asking anyone. The price above is the one the cited source showed when it was checked; the store's page is the final word.</p>
    </section>
  </article>`;
}

export function methodSection(sources) {
  return `
  <section class="method">
    <h2>How this board was checked</h2>
    <p>Every deal on RealTag was found and read by an agent on 28 November 2026, during Black Friday
    weekend, in a public source that tracks the store's own sale — never from a store's marketing
    banner alone, and never invented. A deal only appears when a source printed both the sale price
    and the usual price for that store. Each card names its source and the minute it was read, and
    the store link opens the product's search at that store so the live listing can be compared
    before anyone pays.</p>
    <p>The verdict is arithmetic, not adjectives: TRUE DEAL at 40% off or more, STRONG at 28%,
    FAIR at 15%, THIN below that — plus a cross-store check, because a real 40% discount at the
    wrong store can still cost more than a smaller discount at the right one.</p>
    <h3>Sources read for this board</h3>
    <ul>${sources.map(s => `<li>${s}</li>`).join("")}</ul>
  </section>`;
}
