(function () {
  "use strict";
  const i18n = window.VantaraI18n;
  const products = new Map((window.VANTARA_PRODUCTS || []).map(p => [p.id, p]));
  const cartPage = !!document.getElementById("cartPage");
  const target = cartPage ? document.querySelector(".cart-summary") : document.getElementById("productSummary");
  if (!target || !i18n) return;
  const kind = cartPage ? "cart" : "product";
  const t = key => i18n.t(key);
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  const root = el("section", "ai-analysis");
  const trigger = el("button", "btn btn-outline-dark ai-analysis-trigger");
  trigger.type = "button";
  const details = el("details", "ai-analysis-details");
  const summary = el("summary");
  const content = el("div", "ai-analysis-content");
  details.append(summary, content);
  details.hidden = true;
  const status = el("p", "ai-analysis-status");
  status.setAttribute("role", "status");
  root.append(trigger, status, details);
  target.append(root);
  let pending = null, displayedKey = "", lastCart = "";
  const prefix = "vantara.ai.analysis.catalog-v2.";
  function cartItems() {
    const lines = window.VantaraShop?.getCart() || [];
    const counts = new Map();
    lines.forEach(line => {
      if (products.has(line.id) && Number.isInteger(line.qty) && line.qty > 0 && line.qty <= 99) {
        const variant = typeof line.variant === "string" ? line.variant : "";
        const key = JSON.stringify([line.id, variant]);
        const previous = counts.get(key);
        counts.set(key, { id: line.id, variant, qty: (previous?.qty || 0) + line.qty });
      }
    });
    return [...counts].sort(([a], [b]) => a.localeCompare(b)).map(([, item]) => item);
  }
  function input() {
    return cartPage ? { items: cartItems() } : { productId: target.dataset.productId };
  }
  function signature(data) { return JSON.stringify(data); }
  function cacheKey(data) { return prefix + kind + "." + i18n.getLanguage() + "." + signature(data); }
  function labels() {
    trigger.textContent = t(cartPage ? "Analyze cart with AI" : "Analyze with AI");
    summary.textContent = t("AI analysis results");
    trigger.disabled = !!pending || (cartPage ? !cartItems().length : !products.has(target.dataset.productId));
  }
  function clearCartCache() {
    try {
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const key = sessionStorage.key(i);
        if (key && key.startsWith(prefix + "cart.")) sessionStorage.removeItem(key);
      }
    } catch (_) {}
  }
  function reset() {
    if (pending) pending.abort();
    pending = null;
    displayedKey = "";
    details.hidden = true;
    details.open = false;
    content.replaceChildren();
    status.textContent = "";
    labels();
  }
  function cartChanged() {
    if (!cartPage) return;
    const next = signature(cartItems());
    if (next !== lastCart) {
      lastCart = next;
      clearCartCache();
      reset();
    }
  }
  function money(n) { return "$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 }); }
  function productCard(id) {
    const p = products.get(id);
    if (!p) return null;
    const link = el("a", "ai-analysis-card");
    link.href = "product.html?product=" + encodeURIComponent(p.id);
    const img = el("img"); img.src = p.image; img.alt = ""; img.width = 56; img.height = 56;
    const info = el("span");
    info.append(el("strong", "", p.name), el("small", "", money(p.price)), el("small", "", t("View product")));
    link.append(img, info);
    return link;
  }
  function block(title, value) {
    if (!value || (Array.isArray(value) && !value.length)) return;
    const section = el("div", "ai-analysis-block");
    section.append(el("h3", "", t(title)));
    if (Array.isArray(value)) {
      const list = el("ul");
      value.forEach(v => list.append(el("li", "", v)));
      section.append(list);
    } else section.append(el("p", "", value));
    content.append(section);
  }
  function cards(title, ids) {
    const valid = [...new Set(ids || [])].filter(id => products.has(id));
    if (!valid.length) return;
    const section = el("div", "ai-analysis-block");
    section.append(el("h3", "", t(title)));
    valid.forEach(id => { const card = productCard(id); if (card) section.append(card); });
    content.append(section);
  }
  function render(data) {
    content.replaceChildren();
    const r = data.result;
    block("Overview", r.overview);
    if (cartPage) {
      block("Compatibility", r.compatibility);
      block("Possible overlap", r.overlap);
      if (Number.isFinite(data.merchandiseTotal)) block("Product subtotal", money(data.merchandiseTotal));
      if (Array.isArray(data.savings)) {
        const lines = data.savings.filter(s => products.has(s.from) && products.has(s.to) &&
          Number.isFinite(s.amount) && s.amount > 0).map(s =>
          products.get(s.from).name + " → " + products.get(s.to).name + " × " + s.qty + " · " + money(s.amount));
        block("Potential product savings", lines);
      }
      cards("Accessory recommendations", r.accessories);
    } else {
      block("Advantages", r.advantages);
      block("Limitations", r.limitations);
      block("Suitable for", r.suitability);
      block("Price-to-performance", r.value);
    }
    cards("Alternatives", r.alternatives);
    details.hidden = false;
    details.open = true;
    status.textContent = "";
  }
  trigger.addEventListener("click", async () => {
    if (pending) return;
    const data = input();
    if (cartPage ? !data.items.length : !products.has(data.productId)) return;
    const key = cacheKey(data);
    if (displayedKey === key && !details.hidden) { details.open = !details.open; return; }
    try {
      const cached = JSON.parse(sessionStorage.getItem(key) || "null");
      if (cached?.result) { render(cached); displayedKey = key; return; }
    } catch (_) {}
    const controller = new AbortController();
    pending = controller;
    labels();
    status.textContent = t("Analyzing...");
    details.hidden = true;
    try {
      const response = await fetch("/api/ai/" + kind + "-analysis", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, language: i18n.getLanguage() }), signal: controller.signal
      });
      if (!response.ok) {
        const error = new Error("Analysis failed");
        error.rateLimited = response.status === 429;
        throw error;
      }
      const result = await response.json();
      if (pending !== controller) return;
      if (!result.result || typeof result.result.overview !== "string") throw new Error("Invalid response");
      try { sessionStorage.setItem(key, JSON.stringify(result)); } catch (_) {}
      render(result);
      displayedKey = key;
    } catch (error) {
      if (pending === controller && !controller.signal.aborted)
        status.textContent = t(error.rateLimited ? "Too many requests. Please wait before retrying." : "Analysis unavailable. Please try again.");
    } finally {
      if (pending === controller) { pending = null; labels(); }
    }
  });
  lastCart = signature(cartItems());
  if (cartPage && window.jQuery) window.jQuery(document).on("vantara:cart", cartChanged);
  window.addEventListener("storage", () => { if (cartPage) cartChanged(); });
  document.addEventListener("vantara:language", reset);
  labels();
})();
