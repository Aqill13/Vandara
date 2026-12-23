(function () {
  "use strict";
  const i18n = window.VantaraI18n;
  const products = new Map((window.VANTARA_PRODUCTS || []).map(p => [p.id, p]));
  const productPage = /\/product\.html$/i.test(location.pathname);
  const requestedId = productPage ? (new URLSearchParams(location.search).get("product") || window.VANTARA_PRODUCTS?.[0]?.id) : null;
  const currentProductId = products.has(requestedId) ? requestedId : null;
  const storageKey = "vantara.assistant.history";
  const questions = [
    "Recommend a phone under $1000.",
    "Which laptop is suitable for programming?",
    "Compare two smartphones.",
    "Recommend wireless headphones.",
    "Which phone has the best battery?"
  ];
  const discoveryQuestions = [
    ...questions, "What are the newest products?", "Which products are on sale?",
    "What is the delivery policy?", "What warranty is included?",
    "Recommend a laptop for everyday work.", "Which accessories should I consider?"
  ];
  function shuffled(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  let initialQuestions = shuffled(discoveryQuestions).slice(0, 3);
  let history = [];
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) || "[]");
    if (Array.isArray(saved)) history = saved.filter(m => m && ["user", "assistant"].includes(m.role) &&
      typeof m.text === "string" && m.text.length > 0 && m.text.length <= 4000).slice(-8);
  } catch (_) {}
  let pending = null;
  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }
  function button(cls, text) {
    const node = make("button", cls, text);
    node.type = "button";
    return node;
  }
  const root = make("div", "shopping-assistant");
  const toggle = button("assistant-toggle", "");
  toggle.setAttribute("aria-controls", "assistantPanel");
  toggle.setAttribute("aria-expanded", "false");
  const icon = make("i", "bi bi-chat-dots");
  icon.setAttribute("aria-hidden", "true");
  toggle.append(icon);
  const panel = make("section", "assistant-panel");
  panel.id = "assistantPanel";
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-labelledby", "assistantTitle");
  const header = make("div", "assistant-header");
  const title = make("strong", "", "");
  title.id = "assistantTitle";
  const clear = button("assistant-clear", "");
  const close = button("assistant-close", "×");
  header.append(title, clear, close);
  const log = make("div", "assistant-log");
  log.setAttribute("role", "log");
  log.setAttribute("aria-live", "polite");
  const suggestions = make("div", "assistant-suggestions");
  const form = make("form", "assistant-form");
  const input = make("input", "assistant-input");
  input.type = "text";
  input.maxLength = 1200;
  const send = make("button", "assistant-send", "");
  send.type = "submit";
  const stop = button("assistant-stop", "");
  stop.hidden = true;
  form.append(input, send, stop);
  log.append(suggestions);
  panel.append(header, log, form);
  root.append(toggle, panel);
  document.body.append(root);
  document.body.classList.add("assistant-enabled");

  function save() {
    history = history.slice(-8);
    try { sessionStorage.setItem(storageKey, JSON.stringify(history)); } catch (_) {}
  }
  function scroll() { log.scrollTop = log.scrollHeight; }
  function card(p) {
    const box = make("div", "assistant-card");
    const img = make("img");
    img.src = p.image;
    img.alt = "";
    img.width = 48;
    img.height = 48;
    const details = make("span", "assistant-card-info");
    details.append(make("strong", "", p.name), make("span", "", "$" + p.price.toLocaleString("en-US")),
      make("small", p.inStock ? "assistant-stock" : "", i18n.t(p.inStock ? "In stock" : "Sold out")));
    const actions = make("div", "assistant-card-actions");
    const link = make("a", "", i18n.t("View product"));
    link.dataset.assistantLabel = "View product";
    details.lastChild.dataset.assistantLabel = p.inStock ? "In stock" : "Sold out";
    link.href = p.url + "?product=" + encodeURIComponent(p.id);
    const add = button("assistant-card-add", i18n.t("Add to cart"));
    add.dataset.assistantLabel = "Add to cart";
    add.disabled = !p.inStock;
    add.addEventListener("click", () => {
      if (window.VantaraCart && window.VantaraCart.addProduct(p.id)) {
        add.textContent = i18n.t("Added to your cart");
        setTimeout(() => { add.textContent = i18n.t("Add to cart"); }, 1800);
      }
    });
    actions.append(link, add);
    box.append(img, details, actions);
    return box;
  }
  // Render a small Markdown subset entirely with DOM nodes.
  function inline(parent, value) {
    String(value).split(/(\*\*[^*]+\*\*)/g).forEach(part => {
      if (part.startsWith("**") && part.endsWith("**")) parent.append(make("strong", "", part.slice(2, -2)));
      else parent.append(document.createTextNode(part));
    });
  }
  function table(headers, rows) {
    const wrap = make("div", "assistant-table-wrap");
    const tbl = make("table", "assistant-table");
    const head = make("thead"), headRow = make("tr");
    headers.forEach(value => { const cell = make("th"); cell.scope = "col"; inline(cell, value); headRow.append(cell); });
    head.append(headRow);
    const body = make("tbody");
    rows.forEach(values => {
      const row = make("tr");
      headers.forEach((_, index) => { const cell = make("td"); inline(cell, values[index] || "—"); row.append(cell); });
      body.append(row);
    });
    tbl.append(head, body); wrap.append(tbl);
    return wrap;
  }
  function markdown(value) {
    const body = make("div", "assistant-markdown");
    const lines = String(value).split(/\r?\n/);
    const cells = line => line.trim().replace(/^\||\|$/g, "").split("|").map(s => s.trim());
    let i = 0;
    while (i < lines.length) {
      const line = lines[i].trim();
      if (!line) { i++; continue; }
      if (line.includes("|") && i + 1 < lines.length && /^[\s|:-]+$/.test(lines[i + 1]) && lines[i + 1].includes("-")) {
        const headers = cells(line), rows = []; i += 2;
        while (i < lines.length && lines[i].includes("|")) rows.push(cells(lines[i++]));
        body.append(table(headers, rows)); continue;
      }
      const heading = /^(#{1,6})\s+(.+)$/.exec(line);
      if (heading) {
        const h = make("h4"); inline(h, heading[2]); body.append(h); i++; continue;
      }
      const listMatch = /^(?:([-*])|\d+\.)\s+(.+)$/.exec(line);
      if (listMatch) {
        const ordered = !listMatch[1], list = make(ordered ? "ol" : "ul");
        while (i < lines.length) {
          const match = /^(?:([-*])|\d+\.)\s+(.+)$/.exec(lines[i].trim());
          if (!match || !match[1] !== ordered) break;
          const item = make("li"); inline(item, match[2]); list.append(item); i++;
        }
        body.append(list); continue;
      }
      const paragraph = make("p"); inline(paragraph, line); body.append(paragraph); i++;
    }
    return body;
  }
  function comparison(items) {
    const fields = [...new Set(items.flatMap(p => Object.keys(p.specs || {})))];
    const different = fields.filter(key => new Set(items.map(p => p.specs?.[key] || "")).size > 1).slice(0, 8);
    const rows = [
      [i18n.t("Price"), ...items.map(p => "$" + p.price.toLocaleString("en-US"))],
      [i18n.t("Availability"), ...items.map(p => i18n.t(p.inStock ? "In stock" : "Sold out"))],
      ...different.map(key => [i18n.t(key), ...items.map(p => p.specs?.[key] ? i18n.t(p.specs[key]) : "—")])
    ];
    const section = make("div", "assistant-comparison");
    section.dataset.comparison = items.map(p => p.id).join(",");
    section.append(make("strong", "", i18n.t("Product comparison")), table([i18n.t("Feature"), ...items.map(p => p.name)], rows));
    return section;
  }
  function message(m) {
    const bubble = make("div", "assistant-message " + (m.role === "user" ? "is-user" : "is-assistant"));
    bubble.append(m.role === "assistant" ? markdown(m.text) : make("p", "", m.text));
    if (m.role === "assistant" && Array.isArray(m.ids)) {
      const selected = [...new Set(m.ids)].filter(id => products.has(id)).slice(0, 4);
      if (m.comparison && selected.length > 1) bubble.append(comparison(selected.map(id => products.get(id))));
      selected.forEach(id => {
        if (products.has(id)) bubble.append(card(products.get(id)));
      });
    }
    log.insertBefore(bubble, suggestions);
    scroll();
  }
  function labels() {
    title.textContent = i18n.t("Shopping assistant");
    toggle.setAttribute("aria-label", i18n.t("Shopping assistant"));
    clear.textContent = i18n.t("Clear chat");
    close.setAttribute("aria-label", i18n.t("Close"));
    input.placeholder = i18n.t("Ask about products...");
    input.setAttribute("aria-label", i18n.t("Your message"));
    send.textContent = i18n.t("Send");
    stop.textContent = i18n.t("Stop generation");
    suggestions.replaceChildren();
    if (pending) { suggestions.hidden = true; return; }
    const last = history[history.length - 1];
    let contextual = [];
    if (!last) {
      contextual = currentProductId
        ? shuffled(["Is this product good?", "Show me a cheaper alternative.",
          "Compare this product with a similar one.", "What are the main specifications?"]).slice(0, 3)
        : initialQuestions;
    } else if (last.role === "assistant") {
      const selected = (Array.isArray(last.ids) ? last.ids : []).filter(id => products.has(id));
      const previousUser = [...history].reverse().find(m => m.role === "user")?.text || "";
      const referencedProduct = currentProductId && /this (product|phone|laptop)|bu (məhsul|telefon|noutbuk)/i.test(previousUser)
        ? currentProductId : null;
      const product = products.get(selected[0] || referencedProduct);
      if (product) {
        contextual.push({ key: "What are the key features of {product}?", product: product.name });
        contextual.push("Show me a cheaper alternative.");
        if (selected.length > 1) contextual.push("Compare these products.");
        else contextual.push({ key: "Is {product} worth buying?", product: product.name });
      } else if (/delivery|çatdırıl/i.test(previousUser)) {
        contextual = ["What warranty is included?", "What is the return policy?"];
      } else if (/warranty|zəmanət|return|qaytar/i.test(previousUser)) {
        contextual = ["What is the return policy?", "What is the delivery policy?"];
      } else if (/phone|telefon|smartfon/i.test(previousUser)) {
        contextual = ["Which phone has the best battery?", "Compare two smartphones."];
      } else if (/laptop|noutbuk/i.test(previousUser)) {
        contextual = ["Which laptop is suitable for programming?", "Recommend a laptop for everyday work."];
      }
    }
    contextual.forEach(q => {
      const key = typeof q === "string" ? q : q.key;
      const localize = lang => {
        const template = lang === "en" ? key : i18n.t(key);
        return template.replace("{product}", typeof q === "string" ? "" : q.product);
      };
      const text = localize(i18n.getLanguage());
      const english = localize("en");
      if (history.some(m => m.role === "user" && (m.text === text || m.text === english || m.text === i18n.t(key)))) return;
      const b = button("assistant-suggestion", text);
      b.addEventListener("click", () => submit(text));
      suggestions.append(b);
    });
    suggestions.hidden = !suggestions.children.length;
  }
  function setOpen(open) {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (open) { input.focus(); scroll(); } else toggle.focus();
  }
  function busy(value) {
    send.disabled = value;
    input.disabled = value;
    send.hidden = value;
    stop.hidden = !value;
    suggestions.querySelectorAll("button").forEach(b => { b.disabled = value; });
  }
  async function submit(text, retryState = null) {
    text = String(text || "").trim().slice(0, 1200);
    if (!text || pending) return;
    const prior = retryState ? retryState.prior.slice() : history.slice(-8).map(m => ({
      role: m.role, text: m.text.slice(0, 1200),
      ...(Array.isArray(m.ids) ? { ids: m.ids.filter(id => products.has(id)).slice(0, 4) } : {})
    }));
    const compareIntent = /compar|versus|\bvs\b|müqayis|fərq/i.test(text) ||
      (/which.*better|hansı.*(yaxşı|uyğun)/i.test(text) && history.some(m => m.comparison));
    const payload = () => JSON.stringify({ message: text, language: i18n.getLanguage(), history: prior, currentProductId });
    while (prior.length && new TextEncoder().encode(payload()).length > 11000) prior.shift();
    if (retryState) {
      retryState.node.remove();
    } else {
      log.querySelectorAll(".assistant-retry").forEach(b => b.remove());
      const entry = { role: "user", text };
      history.push(entry);
      save();
      message(entry);
    }
    input.value = "";
    const controller = new AbortController();
    pending = controller;
    busy(true);
    labels();
    const loading = make("div", "assistant-message is-assistant is-loading", i18n.t("Thinking..."));
    log.insertBefore(loading, suggestions);
    scroll();
    try {
      const response = await fetch("/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: payload(),
        signal: controller.signal
      });
      if (!response.ok) {
        const detail = await response.json().catch(() => ({}));
        const failure = new Error("Request failed");
        failure.code = detail.code || (response.status === 429 ? "rate_limited" : response.status === 504 ? "timeout" : "unavailable");
        failure.wait = Number(response.headers.get("Retry-After")) || 30;
        throw failure;
      }
      const data = await response.json();
      if (pending !== controller) return;
      if (typeof data.answer !== "string" || !data.answer.trim()) throw new Error("Invalid response");
      const reply = { role: "assistant", text: data.answer.slice(0, 4000), comparison: compareIntent,
        ids: Array.isArray(data.recommendedProductIds) ? data.recommendedProductIds.filter(id => products.has(id)).slice(0, 4) : [] };
      history.push(reply);
      save();
      loading.remove();
      message(reply);
    } catch (error) {
      if (pending === controller && controller.signal.aborted) {
        loading.textContent = i18n.t("Generation stopped.");
        loading.classList.remove("is-loading");
        loading.dataset.assistantLabel = "Generation stopped.";
      } else if (pending === controller) {
        loading.classList.remove("is-loading");
        loading.classList.add("is-error");
        const messages = {
          rate_limited: "Too many requests. Please wait before retrying.",
          timeout: "The assistant took too long to respond.",
          incomplete: "The assistant could not finish the response.",
          blocked: "Please rephrase your question.",
          configuration: "The assistant is not configured correctly."
        };
        const key = messages[error.code] || "The assistant is temporarily unavailable.";
        const description = make("p", "", i18n.t(key));
        description.dataset.assistantLabel = key;
        loading.replaceChildren(description);
        if (!["blocked", "configuration"].includes(error.code)) {
          const retry = button("assistant-retry", i18n.t("Retry"));
          retry.dataset.assistantLabel = "Retry";
          retry.addEventListener("click", () => submit(text, { prior, node: loading }));
          loading.append(retry);
          if (error.code === "rate_limited") {
            retry.disabled = true;
            setTimeout(() => { retry.disabled = false; }, Math.min(120, Math.max(1, error.wait)) * 1000);
          }
        }
      }
    } finally {
      if (pending === controller) {
        pending = null;
        busy(false);
        labels();
        scroll();
        if (!panel.hidden) input.focus();
      }
    }
  }
  toggle.addEventListener("click", () => setOpen(panel.hidden));
  close.addEventListener("click", () => setOpen(false));
  root.addEventListener("keydown", e => { if (e.key === "Escape" && !panel.hidden) setOpen(false); });
  form.addEventListener("submit", e => { e.preventDefault(); submit(input.value); });
  stop.addEventListener("click", () => { if (pending) pending.abort(); });
  clear.addEventListener("click", () => {
    if (pending) pending.abort();
    pending = null;
    history = [];
    initialQuestions = shuffled(discoveryQuestions).slice(0, 3);
    save();
    log.replaceChildren();
    log.append(suggestions);
    busy(false);
    labels();
    input.focus();
  });
  document.addEventListener("vantara:language", () => {
    labels();
    log.querySelectorAll("[data-assistant-label]").forEach(node => {
      node.textContent = i18n.t(node.dataset.assistantLabel);
    });
    log.querySelectorAll("[data-comparison]").forEach(node => {
      const selected = node.dataset.comparison.split(",").map(id => products.get(id)).filter(Boolean);
      if (selected.length > 1) node.replaceWith(comparison(selected));
    });
    const active = log.querySelector(".is-loading:not(.is-error)");
    if (active) active.textContent = i18n.t("Thinking...");
  });
  const overlays = new Set();
  ["show.bs.modal", "show.bs.offcanvas"].forEach(name => document.addEventListener(name, e => {
    overlays.add(e.target);
    document.body.classList.add("assistant-overlay");
    if (!panel.hidden) { panel.hidden = true; toggle.setAttribute("aria-expanded", "false"); }
  }));
  ["hidden.bs.modal", "hidden.bs.offcanvas"].forEach(name => document.addEventListener(name, e => {
    overlays.delete(e.target);
    if (!overlays.size) document.body.classList.remove("assistant-overlay");
  }));
  history.forEach(message);
  labels();
})();
