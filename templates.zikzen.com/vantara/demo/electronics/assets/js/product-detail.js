(function () {
  "use strict";
  const id = new URLSearchParams(location.search).get("product") || window.VANTARA_PRODUCTS?.[0]?.id;
  const p = (window.VANTARA_PRODUCTS || []).find(item => item.id === id);
  const main = document.querySelector("main");
  if (!main) return;
  if (!p) {
    const notice = document.createElement("p");
    notice.className = "container section-sm";
    notice.textContent = "Product not found.";
    const link = document.createElement("a");
    link.href = "shop.html";
    link.textContent = "Shop now";
    main.append(notice, link);
    return;
  }
  document.title = p.name + " | Vantara Electronics";

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function icon(name) {
    const node = el("i", "bi bi-" + name);
    node.setAttribute("aria-hidden", "true");
    return node;
  }
  function button(cls, text, iconName, attrs) {
    const node = el("button", cls);
    node.type = "button";
    if (iconName) node.append(icon(iconName));
    if (text) node.append(document.createTextNode(" " + text));
    Object.entries(attrs || {}).forEach(([key, value]) => node.setAttribute(key, value));
    return node;
  }
  const section = el("section", "section-sm");
  const container = el("div", "container");
  const row = el("div", "row g-4 g-lg-5");
  const media = el("div", "col-lg-6 col-xl-7");
  const frame = el("a", "zoom-frame glightbox catalog-product-media");
  frame.href = p.image;
  frame.dataset.type = "image";
  const image = el("img");
  image.src = p.image;
  image.alt = p.name;
  image.width = 800;
  image.height = 800;
  frame.append(image);
  media.append(frame);

  const info = el("div", "col-lg-6 col-xl-5");
  const summary = el("div", "product-summary catalog-product-summary");
  summary.id = "productSummary";
  Object.assign(summary.dataset, {
    productId: p.id, name: p.name, price: String(p.price), basePrice: String(p.price),
    oldPrice: String(p.oldPrice || 0), image: p.image,
    url: "product.html?product=" + encodeURIComponent(p.id)
  });
  summary.append(el("p", "product-cat", p.brand), el("h1", "product-name", p.name));
  const price = el("div", "summary-price");
  const current = el("span", "price", "$" + p.price.toLocaleString("en-US"));
  current.dataset.priceDisplay = "";
  const old = el("del");
  old.dataset.oldPriceDisplay = "";
  const save = el("span", "save-tag");
  save.dataset.saveDisplay = "";
  price.append(current, old, save);
  summary.append(price);
  summary.append(el("p", "text-muted", "Illustrative demo price"));

  const highlights = el("ul", "summary-highlights");
  (p.highlight || "").split(" · ").filter(Boolean).forEach(value => {
    const line = el("li");
    line.append(icon("check2"), el("span", "", value));
    highlights.append(line);
  });
  if (highlights.children.length) summary.append(highlights);

  function group(type, label, value) {
    const block = el("div", "option-group");
    block.dataset.optionGroup = type;
    const heading = el("p", "option-label", label + ": ");
    const selected = el("span", "", value);
    selected.dataset.optionValue = "";
    heading.append(selected);
    block.append(heading);
    summary.append(block);
    return block;
  }
  function radioGroup(label, cls) {
    const list = el("div", cls);
    list.setAttribute("role", "radiogroup");
    list.setAttribute("aria-label", label);
    return list;
  }
  if (p.colors && p.colors.length && p.colors[0].name !== "Standard") {
    const block = group("color", "Color", p.colors[0].name);
    const colors = radioGroup("Color", "swatch-list");
    p.colors.forEach((color, index) => {
      const swatch = button("swatch swatch-lg" + (index === 0 ? " is-active" : ""), "", "", {
        role: "radio", "aria-checked": String(index === 0), "aria-label": color.name
      });
      swatch.style.setProperty("--swatch", color.hex);
      swatch.dataset.option = "color";
      swatch.dataset.value = color.name;
      swatch.addEventListener("click", () => {
        const candidate = color.image || p.image;
        const probe = new Image();
        probe.onload = () => {
          if (!swatch.classList.contains("is-active")) return;
          image.src = candidate;
          frame.href = candidate;
          summary.dataset.image = candidate;
        };
        probe.onerror = () => {
          if (!swatch.classList.contains("is-active")) return;
          image.src = p.image;
          frame.href = p.image;
          summary.dataset.image = p.image;
        };
        probe.src = candidate;
      });
      colors.append(swatch);
    });
    block.append(colors);
  }
  if (p.specs && p.specs.Storage) {
    const block = group("storage", "Storage", p.specs.Storage);
    const choices = radioGroup("Storage", "option-pills option-cards");
    const choice = button("option-pill is-active", "", "", { role: "radio", "aria-checked": "true" });
    choice.dataset.option = "storage";
    choice.dataset.value = p.specs.Storage;
    choice.dataset.priceAdd = "0";
    choice.append(el("span", "", p.specs.Storage), el("small", "", "Included"));
    choices.append(choice);
    block.append(choices);
  }
  if (p.specs && p.specs.Memory) {
    const block = group("memory", "Memory", p.specs.Memory);
    const choices = radioGroup("Memory", "option-pills option-cards");
    const choice = button("option-pill is-active", "", "", { role: "radio", "aria-checked": "true" });
    choice.dataset.option = "memory";
    choice.dataset.value = p.specs.Memory;
    choice.dataset.priceAdd = "0";
    choice.append(el("span", "", p.specs.Memory), el("small", "", "Included"));
    choices.append(choice);
    block.append(choices);
  }
  const stock = el("p", "stock-line");
  const status = el("span", "stock-status" + (p.inStock ? " in-stock" : ""));
  status.append(icon(p.inStock ? "check-circle-fill" : "x-circle"), document.createTextNode(p.inStock ? " In stock" : " Sold out"));
  stock.append(status);
  summary.append(stock);

  const buy = el("div", "buy-row");
  const qty = el("div", "qty");
  qty.append(button("", "", "dash", { "data-qty-minus": "", "aria-label": "Decrease quantity" }));
  const count = el("input");
  count.type = "number"; count.min = "1"; count.max = "20"; count.value = "1";
  count.dataset.qtyInput = ""; count.setAttribute("aria-label", "Quantity");
  qty.append(count, button("", "", "plus", { "data-qty-plus": "", "aria-label": "Increase quantity" }));
  const add = button("btn btn-primary btn-lg flex-grow-1", "Add to cart", "bag-plus", { "data-add-to-cart": "", "data-open-cart": "" });
  const wish = button("icon-btn icon-btn-outline icon-btn-lg", "", "heart", { "data-wishlist-toggle": "", "aria-label": "Save to wishlist", "aria-pressed": "false" });
  const compare = button("icon-btn icon-btn-outline icon-btn-lg", "", "arrow-left-right", { "data-compare-toggle": "", "aria-label": "Compare", "aria-pressed": "false" });
  add.disabled = !p.inStock;
  buy.append(qty, add, wish, compare);
  const now = button("btn btn-dark btn-lg w-100", "Buy it now", "", { "data-buy-now": "" });
  now.disabled = !p.inStock;
  summary.append(buy, now, el("p", "summary-text mt-3", p.blurb));
  info.append(summary);
  row.append(media, info);
  container.append(row);

  const specs = el("div", "spec-block mt-5");
  specs.append(el("h2", "tab-title", "Specifications"));
  const list = el("dl", "spec-list");
  Object.entries(p.specs || {}).forEach(([key, value]) => {
    const line = el("div");
    line.append(el("dt", "", key), el("dd", "", value));
    list.append(line);
  });
  specs.append(list);
  if (p.sourceUrl) {
    const source = el("a", "link-arrow", "Manufacturer specifications");
    source.href = p.sourceUrl;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    specs.append(source);
  }
  container.append(specs);
  section.append(container);
  main.replaceChildren(section);
})();
