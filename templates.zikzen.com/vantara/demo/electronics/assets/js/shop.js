/**
 * Template Name: Vantara - Multipurpose HTML Template
 * File: shop.js - cart, wishlist, compare and shop pages (used by every shop demo)
 * Version: 1.0.0
 * Author: ZikZen Solutions
 * Requires: jQuery 4, Bootstrap 5.3 (bundle), Swiper 14. Load after core.js.
 *
 * Everything is saved in the visitor's browser (localStorage), so the cart,
 * wishlist and compare list work across pages without a server. Connect the
 * checkout to your own shop system when you go live.
 * ------------------------------------------------------------------
 * TABLE OF CONTENTS
 *  01. Helpers & storage
 *  02. Cart
 *  03. Wishlist & compare
 *  04. Notifications
 *  05. Quantity steppers
 *  06. Add to cart & product cards
 *  07. Quick view
 *  08. Search suggestions
 *  09. Hotspots & shop the look
 *  10. Shop filters
 *  11. Product page
 *  12. Recently viewed
 *  13. Totals & discount codes
 *  14. Cart page
 *  15. Checkout
 *  16. Order confirmation
 *  17. Wishlist & compare pages
 *  18. Trade-in estimate
 *  19. Skin quiz, gift cards & rewards
 *  20. Track order & account
 *  21. Start
 * ------------------------------------------------------------------
 */
(function ($) {
  "use strict";

  /* ----------------------------------------------------------------
   * 01. Helpers & storage
   * -------------------------------------------------------------- */
  var CATALOG = window.VANTARA_PRODUCTS || [];
  function detailUrl(product) {
    var url = product.url || "product.html";
    return url === "product.html" && product.id ? url + "?product=" + encodeURIComponent(product.id) : url;
  }
  $("[data-product-id]").each(function () {
    var $item = $(this);
    var id = $item.attr("data-product-id");
    $item.find('a[href="product.html"]').attr("href", detailUrl({ id: id }));
    if ($item.attr("data-url") === "product.html") $item.attr("data-url", detailUrl({ id: id }));
  });
  // Each shop demo keeps its own cart: <body data-store="tech"> saves "vantara.tech.cart" and so on.
  // Without data-store the keys are "vantara.cart", "vantara.wishlist"...
  var STORE = String($("body").attr("data-store") || "").replace(/[^\w-]/g, "");
  var PREFIX = STORE ? "vantara." + STORE + "." : "vantara.";
  var KEYS = { cart: PREFIX + "catalog-v2.cart", wishlist: PREFIX + "catalog-v2.wishlist", compare: PREFIX + "catalog-v2.compare", recent: PREFIX + "catalog-v2.recent" };
  var COMPARE_MAX = 4;
  var ORDER_KEY = PREFIX + "lastOrder";
  var COUPON_KEY = PREFIX + "coupon";
  var NOTE_KEY = PREFIX + "note";
  var QUIZ_KEY = PREFIX + "quiz";
  // Product image size for the cart, search and card markup. Set <body data-image-height="800"> for square images.
  var IMG_SIZE = 'width="800" height="' + (parseInt($("body").attr("data-image-height"), 10) || 1000) + '"';
  // <body data-compare="off"> for a demo without a compare page: cards drawn by this script get no compare button
  var COMPARE_ON = $("body").attr("data-compare") !== "off";
  // Word used in the free delivery messages: <body data-shipping-word="shipping"> says "free shipping"
  var SHIP_WORD = $("body").attr("data-shipping-word") || "delivery";
  // Demo discount codes. Replace with codes checked by your shop system.
  var COUPONS = {
    VANTARA10: { type: "percent", value: 10, text: "10% off" },
    WELCOME50: { type: "fixed", value: 50, min: 300, text: "$50 off orders over $300" }
  };
  // A demo can add its own codes in its data file: window.VANTARA_COUPONS = { CODE: {...} }
  $.extend(COUPONS, window.VANTARA_COUPONS || {});
  var ROOMS = { living: "Living room", dining: "Dining room", bedroom: "Bedroom", office: "Home office" };
  var memory = {}; // used when the browser blocks localStorage

  function read(key) {
    try {
      var value = JSON.parse(window.localStorage.getItem(key));
      return Array.isArray(value) ? value : [];
    } catch (e) {
      return (memory[key] || []).slice();
    }
  }

  function write(key, value) {
    memory[key] = value;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) { /* private mode: keep the in-memory copy */ }
  }

  function readValue(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) {
      return key in memory ? memory[key] : fallback;
    }
  }

  function writeValue(key, value) {
    memory[key] = value;
    try {
      if (value === null) {
        window.localStorage.removeItem(key);
      } else {
        window.localStorage.setItem(key, JSON.stringify(value));
      }
    } catch (e) { /* private mode: keep the in-memory copy */ }
  }

  function money(amount) {
    var value = Number(amount) || 0;
    var whole = Math.round(value * 100) % 100 === 0;
    return "$" + value.toLocaleString("en-US", {
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: whole ? 0 : 2
    });
  }

  function escapeHtml(text) {
    return String(text == null ? "" : text)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function findProduct(id) {
    for (var i = 0; i < CATALOG.length; i++) {
      if (CATALOG[i].id === id) return CATALOG[i];
    }
    return null;
  }

  // Reads product details from the closest element with data-product-id
  function productFrom($context) {
    return {
      id: $context.attr("data-product-id"),
      name: $context.attr("data-name"),
      price: parseFloat($context.attr("data-price")) || 0,
      image: $context.attr("data-image"),
      url: $context.attr("data-url") || "product.html",
      variant: $context.attr("data-variant") || ""
    };
  }

  function starsHtml(rating) {
    var html = "";
    for (var i = 1; i <= 5; i++) {
      var icon = rating >= i ? "bi-star-fill" : (rating >= i - 0.5 ? "bi-star-half" : "bi-star");
      html += '<i class="bi ' + icon + '" aria-hidden="true"></i>';
    }
    return '<span class="stars" role="img" aria-label="Rated ' + rating + ' out of 5">' + html + "</span>";
  }

  function debounce(fn, wait) {
    var timer;
    return function () {
      var context = this;
      var args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(context, args); }, wait);
    };
  }

  function bump($elements) {
    $elements.removeClass("is-bumped");
    void document.body.offsetWidth; // restart the animation
    $elements.addClass("is-bumped");
  }

  function openMiniCart() {
    var element = document.getElementById("miniCart");
    if (element && window.bootstrap) window.bootstrap.Offcanvas.getOrCreateInstance(element).show();
  }

  /* ----------------------------------------------------------------
   * 02. Cart
   * -------------------------------------------------------------- */
  function refreshCartImages(items) {
    return items.map(function (item) {
      var product = findProduct(item.id);
      return product ? $.extend({}, item, { image: product.image }) : item;
    });
  }
  var cart = refreshCartImages(read(KEYS.cart));
  var lastCount = null;

  function cartCount() {
    return cart.reduce(function (sum, item) { return sum + item.qty; }, 0);
  }

  function cartTotal() {
    return cart.reduce(function (sum, item) { return sum + item.qty * item.price; }, 0);
  }

  function addToCart(item, qty) {
    if (!item || !item.id) return;
    var key = item.id + "|" + (item.variant || "");
    var existing = cart.filter(function (line) { return line.key === key; })[0];
    if (existing) {
      existing.qty = Math.min(99, existing.qty + qty);
    } else {
      cart.push($.extend({}, item, { key: key, qty: qty }));
    }
    saveCart();
  }

  function saveCart() {
    write(KEYS.cart, cart);
    renderCart();
  }

  function cartItemHtml(item) {
    var name = escapeHtml(item.name);
    return '<li class="mini-cart-item" data-key="' + escapeHtml(item.key) + '">' +
      '<a class="mini-cart-thumb" href="' + escapeHtml(item.url) + '" tabindex="-1" aria-hidden="true"><img src="' + escapeHtml(item.image) + '" alt="" ' + IMG_SIZE + '></a>' +
      '<div class="mini-cart-info">' +
        '<a class="mini-cart-name" href="' + escapeHtml(item.url) + '">' + name + "</a>" +
        (item.variant ? '<span class="mini-cart-variant">' + escapeHtml(item.variant) + "</span>" : "") +
        '<div class="mini-cart-row">' +
          '<div class="qty qty-sm">' +
            '<button type="button" data-qty-minus aria-label="Decrease quantity of ' + name + '"><i class="bi bi-dash" aria-hidden="true"></i></button>' +
            '<input type="number" value="' + item.qty + '" min="1" max="99" inputmode="numeric" aria-label="Quantity of ' + name + '" data-qty-input data-cart-qty>' +
            '<button type="button" data-qty-plus aria-label="Increase quantity of ' + name + '"><i class="bi bi-plus" aria-hidden="true"></i></button>' +
          "</div>" +
          '<span class="mini-cart-price">' + money(item.price * item.qty) + "</span>" +
        "</div>" +
      "</div>" +
      '<button class="mini-cart-remove" type="button" data-cart-remove aria-label="Remove ' + name + '"><i class="bi bi-x" aria-hidden="true"></i></button>' +
      "</li>";
  }

  function renderCart() {
    var count = cartCount();
    var total = cartTotal();
    var $counts = $("[data-cart-count]");
    $counts.text(count).toggleClass("is-empty", count === 0);
    if (lastCount !== null && count > lastCount) bump($counts);
    lastCount = count;
    $("[data-cart-count-text]").text("(" + count + ")");
    $("[data-cart-subtotal]").text(money(total));

    var $mini = $("#miniCart");
    $mini.toggleClass("is-empty", cart.length === 0);
    $mini.find("[data-cart-items]").html(cart.map(cartItemHtml).join(""));

    var threshold = parseFloat($mini.attr("data-free-shipping")) || 0;
    if (threshold > 0) {
      var left = Math.max(0, threshold - total);
      var $progress = $mini.find("[data-shipping-progress]");
      $progress.toggleClass("is-free", left === 0);
      $progress.find("[data-shipping-text]").html(left > 0
        ? "Spend <strong>" + money(left) + "</strong> more for free " + SHIP_WORD
        : "Nice! Your order ships <strong>free</strong>");
      $progress.find("[data-shipping-bar]").css("width", Math.min(100, (total / threshold) * 100) + "%");
    }
    $(document).trigger("vantara:cart", [cart]);
  }

  $(document).on("click", "[data-cart-remove]", function () {
    var key = $(this).closest("[data-key]").attr("data-key");
    cart = cart.filter(function (item) { return item.key !== key; });
    saveCart();
  });

  $(document).on("change", "[data-cart-qty]", function () {
    var key = $(this).closest("[data-key]").attr("data-key");
    var $list = $(this).closest("[data-cart-items], [data-cart-lines]");
    var qty = Math.max(1, Math.min(99, parseInt(this.value, 10) || 1));
    cart.forEach(function (item) { if (item.key === key) item.qty = qty; });
    saveCart();
    // keep keyboard focus on the same field after the list re-renders
    $list.children().filter(function () { return $(this).attr("data-key") === key; }).find("[data-cart-qty]").trigger("focus");
  });

  /* ----------------------------------------------------------------
   * 03. Wishlist & compare
   * -------------------------------------------------------------- */
  var lists = { wishlist: read(KEYS.wishlist), compare: read(KEYS.compare) };

  function inList(name, id) {
    return lists[name].some(function (item) { return item.id === id; });
  }

  function toggleList(name, item) {
    if (inList(name, item.id)) {
      lists[name] = lists[name].filter(function (entry) { return entry.id !== item.id; });
      write(KEYS[name], lists[name]);
      renderLists();
      $(document).trigger("vantara:lists", [name]);
      return false;
    }
    if (name === "compare" && lists.compare.length >= COMPARE_MAX) {
      notify({ title: "Compare list is full", text: "You can compare up to " + COMPARE_MAX + " products." });
      return null;
    }
    lists[name].push({ id: item.id, name: item.name, price: item.price, image: item.image, url: item.url });
    write(KEYS[name], lists[name]);
    renderLists();
    $(document).trigger("vantara:lists", [name]);
    return true;
  }

  function renderLists() {
    $.each(["wishlist", "compare"], function (_, name) {
      var count = lists[name].length;
      $("[data-" + name + "-count]").text(count).toggleClass("is-empty", count === 0);
      $("[data-" + name + "-toggle]").each(function () {
        var $button = $(this);
        var id = $button.closest("[data-product-id]").attr("data-product-id");
        var active = !!id && inList(name, id);
        $button.toggleClass("is-active", active).attr("aria-pressed", String(active));
        if (name === "wishlist") {
          $button.find(".bi").toggleClass("bi-heart-fill", active).toggleClass("bi-heart", !active);
        }
      });
    });
  }

  $(document).on("click", "[data-wishlist-toggle], [data-compare-toggle]", function () {
    var $button = $(this);
    var name = $button.is("[data-wishlist-toggle]") ? "wishlist" : "compare";
    var item = productFrom($button.closest("[data-product-id]"));
    if (!item.id) return;
    var added = toggleList(name, item);
    if (added === null) return;
    var link = name === "wishlist" ? "wishlist.html" : "compare.html";
    notify({
      image: item.image,
      title: added ? (name === "wishlist" ? "Saved to your wishlist" : "Added to compare") : (name === "wishlist" ? "Removed from your wishlist" : "Removed from compare"),
      text: item.name,
      action: added ? { label: "View", href: link } : null
    });
    bump($("[data-" + name + "-count]"));
  });

  /* ----------------------------------------------------------------
   * 04. Notifications
   * notify({ title, text, image, action: { label, href } or { label, cart: true } })
   * -------------------------------------------------------------- */
  function notify(options) {
    var $holder = $("#shopToasts");
    if (!$holder.length) return;
    var action = "";
    if (options.action) {
      if (options.action.cart) {
        action = '<button class="toast-action" type="button" data-toast-cart>' + escapeHtml(options.action.label) + "</button>";
      } else if (options.action.undo) {
        undoAction = options.action.undo;
        action = '<button class="toast-action" type="button" data-toast-undo>' + escapeHtml(options.action.label) + "</button>";
      } else {
        action = '<a class="toast-action" href="' + escapeHtml(options.action.href) + '">' + escapeHtml(options.action.label) + "</a>";
      }
    }
    var $toast = $('<div class="toast shop-toast" role="status" aria-atomic="true"></div>').html(
      (options.image ? '<img src="' + escapeHtml(options.image) + '" alt="" ' + IMG_SIZE + '>' : "") +
      '<div class="toast-text"><strong>' + escapeHtml(options.title) + "</strong>" +
      (options.text ? "<span>" + escapeHtml(options.text) + "</span>" : "") + "</div>" + action +
      '<button class="btn-close btn-close-white" type="button" data-bs-dismiss="toast" aria-label="Close"></button>'
    );
    $holder.children(".shop-toast").slice(0, -2).remove(); // keep at most three on screen
    $holder.append($toast);
    if (window.bootstrap && window.bootstrap.Toast) {
      var toast = new window.bootstrap.Toast($toast[0], { delay: 3500 });
      $toast[0].addEventListener("hidden.bs.toast", function () { $toast.remove(); });
      toast.show();
    } else {
      $toast.addClass("show");
      setTimeout(function () { $toast.remove(); }, 3500);
    }
  }

  var undoAction = null;
  $(document).on("click", "[data-toast-undo]", function () {
    $(this).closest(".toast").find("[data-bs-dismiss]").trigger("click");
    if (typeof undoAction === "function") undoAction();
    undoAction = null;
  });

  $(document).on("click", "[data-toast-cart]", function () {
    $(this).closest(".toast").find("[data-bs-dismiss]").trigger("click");
    openMiniCart();
  });

  /* ----------------------------------------------------------------
   * 05. Quantity steppers
   * <div class="qty"><button data-qty-minus> <input data-qty-input> <button data-qty-plus></div>
   * -------------------------------------------------------------- */
  function clampQty(input) {
    var min = parseInt(input.min, 10) || 1;
    var max = parseInt(input.max, 10) || 99;
    var value = parseInt(input.value, 10);
    input.value = Math.max(min, Math.min(max, isNaN(value) ? min : value));
  }

  $(document).on("click", "[data-qty-minus], [data-qty-plus]", function () {
    var input = $(this).siblings("[data-qty-input]")[0];
    if (!input) return;
    var step = $(this).is("[data-qty-plus]") ? 1 : -1;
    input.value = (parseInt(input.value, 10) || 1) + step;
    clampQty(input);
    $(input).trigger("change");
  });

  $(document).on("blur", "[data-qty-input]", function () { clampQty(this); });

  /* ----------------------------------------------------------------
   * 06. Add to cart & product cards
   * Any button with [data-add-to-cart] inside an element with
   * data-product-id, data-name, data-price, data-image (and optional
   * data-variant, data-url). Add [data-open-cart] to open the cart.
   * -------------------------------------------------------------- */
  function addFrom($context, qty, $button) {
    var item = productFrom($context);
    if (!item.id) return null;
    addToCart(item, qty);
    if ($button && $button.hasClass("product-add")) {
      var original = $button.html();
      $button.addClass("is-added").html('<i class="bi bi-check2" aria-hidden="true"></i> Added');
      setTimeout(function () { $button.removeClass("is-added").html(original); }, 1600);
    }
    return item;
  }

  // Shared explicit cart action for the shopping assistant.
  window.VantaraCart = {
    addProduct: function (id) {
      var product = findProduct(id);
      if (!product || !product.inStock) return false;
      addToCart({
        id: product.id, name: product.name, price: product.price, image: product.image,
        url: detailUrl(product), variant: product.colors[0] ? product.colors[0].name : ""
      }, 1);
      notify({ image: product.image, title: "Added to your cart", text: product.name,
        action: { label: "View cart", cart: true } });
      return true;
    }
  };

  $(document).on("click", "[data-add-to-cart]", function () {
    var $button = $(this);
    var $context = $button.closest("[data-product-id]");
    var qty = parseInt($context.find("[data-qty-input]").first().val(), 10) || 1;
    var item = addFrom($context, qty, $button);
    if (!item) return;

    var modal = $button.closest(".modal")[0];
    if (modal && window.bootstrap) window.bootstrap.Modal.getOrCreateInstance(modal).hide();

    if ($button.is("[data-open-cart]")) {
      openMiniCart();
    } else {
      notify({
        image: item.image,
        title: "Added to your cart",
        text: (qty > 1 ? qty + " x " : "") + item.name,
        action: { label: "View cart", cart: true }
      });
    }
  });

  // Color swatches on product cards swap the image
  $(document).on("click", ".product-card .swatch[data-swatch-image]", function () {
    var $swatch = $(this);
    var $card = $swatch.closest(".product-card");
    $card.find(".product-swatches .swatch").removeClass("is-active").attr("aria-pressed", "false");
    $swatch.addClass("is-active").attr("aria-pressed", "true");
    $card.find(".img-main").attr("src", $swatch.attr("data-swatch-image"));
    $card.attr({ "data-image": $swatch.attr("data-swatch-image"), "data-variant": $swatch.attr("data-swatch-name") });
  });

  /* ----------------------------------------------------------------
   * 07. Quick view
   * -------------------------------------------------------------- */
  var $quickView = $("#quickView");

  function openQuickView(product, $card) {
    var $body = $quickView.find("[data-qv-product]");
    var image = ($card && $card.attr("data-image")) || product.image;
    var variant = ($card && $card.attr("data-variant")) || (product.colors[0] && product.colors[0].name) || "";

    $body.attr({
      "data-product-id": product.id,
      "data-name": product.name,
      "data-price": product.price,
      "data-image": image,
      "data-url": detailUrl(product),
      "data-variant": variant
    });
    $quickView.find(".link-arrow").attr("href", detailUrl(product));
    $quickView.find("[data-qv-image]").attr({ src: image, alt: product.name });
    $quickView.find("[data-qv-name]").text(product.name);
    $quickView.find("[data-qv-category]").text(product.categoryName);
    $quickView.find("[data-qv-rating]").empty();
    $quickView.find("[data-qv-price]").html('<span class="price">' + money(product.price) + "</span>" +
      (product.oldPrice ? ' <del><span class="visually-hidden">Was </span>' + money(product.oldPrice) + "</del>" : ""));
    $quickView.find("[data-qv-blurb]").text(product.blurb);
    $quickView.find("[data-qv-color]").text(variant);
    $quickView.find("[data-qv-option-label]").text(product.variantLabel || "Color");
    $quickView.find("[data-qv-swatches]").attr({ role: "radiogroup", "aria-label": product.variantLabel || "Color" }).html(product.colors.map(function (color) {
      var active = color.name === variant;
      return '<button class="swatch swatch-lg' + (active ? " is-active" : "") + '" type="button" role="radio" aria-checked="' + active + '" tabindex="' + (active ? 0 : -1) + '"' +
        ' aria-label="' + escapeHtml(color.name) + '" style="--swatch: ' + escapeHtml(color.hex) + '"' +
        ' data-image="' + escapeHtml(color.image) + '" data-value="' + escapeHtml(color.name) + '"></button>';
    }).join("")).prop("hidden", product.colors.length < 2); // one size only: just the label
    $quickView.find("[data-qty-input]").val(1);
    $quickView.find("[data-add-to-cart]").prop("disabled", !product.inStock).text(product.inStock ? "Add to cart" : "Sold out");
    renderLists();
    recordRecent(product.id);
    if (window.bootstrap) window.bootstrap.Modal.getOrCreateInstance($quickView[0]).show();
  }

  $(document).on("click", "[data-quick-view]", function () {
    var $card = $(this).closest("[data-product-id]");
    var product = findProduct($card.attr("data-product-id"));
    if (product && $quickView.length) openQuickView(product, $card);
  });

  $quickView.on("click", "[data-qv-swatches] .swatch", function () {
    var $swatch = $(this);
    selectRadio($swatch);
    $quickView.find("[data-qv-image]").attr("src", $swatch.attr("data-image"));
    $quickView.find("[data-qv-color]").text($swatch.attr("data-value"));
    $quickView.find("[data-qv-product]").attr({ "data-image": $swatch.attr("data-image"), "data-variant": $swatch.attr("data-value") });
  });

  // Radio-style buttons (swatches, option pills): click and arrow keys
  function selectRadio($button) {
    $button.closest("[role='radiogroup']").find("[role='radio']").removeClass("is-active").attr({ "aria-checked": "false", tabindex: "-1" });
    $button.addClass("is-active").attr({ "aria-checked": "true", tabindex: "0" });
  }

  $(document).on("keydown", "[role='radiogroup'] [role='radio']", function (event) {
    var keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (!keys[event.key]) return;
    event.preventDefault();
    var $all = $(this).closest("[role='radiogroup']").find("[role='radio']");
    var index = ($all.index(this) + keys[event.key] + $all.length) % $all.length;
    $all.eq(index).trigger("focus").trigger("click");
  });

  /* ----------------------------------------------------------------
   * 08. Search suggestions
   * -------------------------------------------------------------- */
  var $searchInput = $("#searchInput");
  var $searchResults = $("[data-search-results]");

  function normalizeSearch(text) {
    return String(text).toLowerCase().replace(/\u0307/g, "").replace(/ı/g, "i");
  }

  function matches(product, words) {
    var text = normalizeSearch(product.name + " " + window.VantaraI18n.searchText(product.categoryName) + " " + (product.brand || "") + " " + (product.material || "") + " " + (product.highlight || "") + " " + (product.tags || "") + " " +
      product.colors.map(function (c) { return window.VantaraI18n.searchText(c.name); }).join(" "));
    return words.every(function (word) { return text.indexOf(word) !== -1; });
  }

  function highlight(text, query) {
    var safe = escapeHtml(text);
    var pattern = escapeHtml(query).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return pattern ? safe.replace(new RegExp("(" + pattern + ")", "ig"), "<mark>$1</mark>") : safe;
  }

  $(document).on("vantara:language", function () {
    if ($searchInput.val()) $searchInput.trigger("input");
  });

  $searchInput.on("input", debounce(function () {
    var query = String($searchInput.val() || "").trim();
    if (query.length < 2) {
      $searchResults.empty();
      $(document).trigger("vantara:search");
      return;
    }
    var words = normalizeSearch(query).split(/\s+/);
    var hits = CATALOG.filter(function (product) { return matches(product, words); }).slice(0, 6);
    var allLink = '<a class="link-arrow" href="shop.html?q=' + encodeURIComponent(query) + '">' + escapeHtml(window.VantaraI18n.t("See all results for")) + ' &ldquo;' + escapeHtml(query) + '&rdquo; <i class="bi bi-arrow-right" aria-hidden="true"></i></a>';
    if (!hits.length) {
      // data-search-tip on the field sets the hint, for example: Try "phone" or "headphones".
      var tip = $searchInput.attr("data-search-tip");
      $searchResults.html('<p class="search-none">' + escapeHtml(window.VantaraI18n.t("No products found for")) + ' &ldquo;' + escapeHtml(query) + '&rdquo;. ' +
        (tip ? escapeHtml(tip) : "Try &ldquo;sofa&rdquo; or &ldquo;oak&rdquo;.") + "</p>");
      $(document).trigger("vantara:search");
      return;
    }
    $searchResults.html('<ul class="search-results-grid">' + hits.map(function (product) {
      return '<li><a class="search-hit" href="' + escapeHtml(detailUrl(product)) + '"><img src="' + escapeHtml(product.image) + '" alt="" ' + IMG_SIZE + '>' +
        '<span class="search-hit-text"><span class="search-hit-name">' + highlight(product.name, query) + "</span><small>" + money(product.price) + " &middot; " + escapeHtml(product.categoryName) + "</small></span></a></li>";
    }).join("") + "</ul>" + allLink);
    $(document).trigger("vantara:search");
  }, 150));

  $("#searchPanel").on("shown.bs.offcanvas", function () { $searchInput.trigger("focus"); });

  // Buttons with [data-search-focus] (mobile shortcut bar) jump to the search field
  $(document).on("click", "[data-search-focus]", function () {
    if (!$searchInput.length) return;
    window.scrollTo({ top: 0, behavior: "smooth" });
    $searchInput.trigger("focus");
  });

  // Search box in the header ([data-search-dropdown]): results open as a dropdown under the field
  var $searchBox = $searchInput.closest("[data-search-dropdown]");
  if ($searchBox.length) {
    var setSearchOpen = function (open) {
      $searchBox.toggleClass("is-open", open);
    };
    $(document).on("vantara:search", function () { setSearchOpen($searchResults.children().length > 0); });
    $searchInput.on("focus", function () { if ($searchResults.children().length) setSearchOpen(true); });
    $searchInput.on("keydown", function (event) { if (event.key === "Escape") setSearchOpen(false); });
    $(document).on("click focusin", function (event) {
      if (!$(event.target).closest("[data-search-dropdown]").length) setSearchOpen(false);
    });
  }

  /* ----------------------------------------------------------------
   * 09. Hotspots & shop the look
   * -------------------------------------------------------------- */
  function closeHotspots($except) {
    $(".hotspot.is-open").not($except || $()).removeClass("is-open").find(".hotspot-dot").attr("aria-expanded", "false");
  }

  $(document).on("click", ".hotspot-dot", function () {
    var $spot = $(this).closest(".hotspot");
    var open = !$spot.hasClass("is-open");
    closeHotspots($spot);
    $spot.toggleClass("is-open", open);
    $(this).attr("aria-expanded", String(open));
  });

  $(document).on("click", function (event) {
    if (!$(event.target).closest(".hotspot").length) closeHotspots();
  });

  $(document).on("keydown", function (event) {
    if (event.key === "Escape") closeHotspots();
  });

  $(document).on("click", "[data-add-look]", function () {
    var count = 0;
    $(this).closest("[data-look]").find(".look-item[data-product-id]").each(function () {
      if (addFrom($(this), 1)) count++;
    });
    notify({ title: count + " items added to your cart", text: "The complete look is in your cart.", action: { label: "View cart", cart: true } });
  });

  /* ----------------------------------------------------------------
   * 10. Shop filters
   * Products: #shopGrid > [data-shop-item] with data-category, data-colors,
   * data-material, data-price, data-rating, data-stock, data-added,
   * data-popularity and data-search. Filters: #filterForm.
   * Any other checkbox group in the form (for example name="brand")
   * filters by the item's attribute of the same name (data-brand).
   * -------------------------------------------------------------- */
  // Populate catalog-dependent UI before initializing the existing filters.
  var brands = [...new Set(CATALOG.map(function (p) { return p.brand; }))].sort();
  $(".footer-bottom-links").each(function () {
    $("<li>").append($("<a>", { href: "image-credits.html", text: "Image credits" })).appendTo(this);
  });
  $(".brand-list").each(function () {
    var $list = $(this).empty();
    brands.forEach(function (brand) {
      if (brand === "JBL" || brand === "LG") return;
      var $logo = $("<a>", { class: "brand-logo", href: "shop.html?brand=" + brand.toLowerCase() });
      $("<img>", { src: "assets/images/brands/" + brand.toLowerCase() + ".svg",
        alt: brand, loading: "lazy" }).attr({ width: 80, height: 32 }).appendTo($logo);
      $("<li>").append($logo).appendTo($list);
    });
  });
  var $brandList = $("#filterForm [data-catalog-brands]");
  if ($brandList.length) {
    $brandList.empty();
    brands.forEach(function (brand) {
      var value = brand.toLowerCase();
      var id = "f-brand-" + value;
      var count = CATALOG.filter(function (p) { return p.brand === brand; }).length;
      var $li = $("<li>");
      $("<input>", { type: "checkbox", class: "form-check-input", id: id, name: "brand", value: value }).appendTo($li);
      $("<label>", { class: "form-check-label", for: id, text: brand }).appendTo($li);
      $("<span>", { class: "filter-count", text: count }).appendTo($li);
      $brandList.append($li);
    });
  }
  $("#filterForm input[name='rating'], #filterForm input[name='color'], #filterForm input[name='material'], #filterForm input[name='offer']")
    .closest(".filter-group").remove();
  $("[data-shop-sort] option[value='rating']").remove();
  var $catalogGrid = $("#shopGrid");
  if ($catalogGrid.length) {
    $catalogGrid.empty();
    CATALOG.forEach(function (p, index) {
      var $item = $("<div>", { class: "col", "data-shop-item": "", "data-category": p.category,
        "data-brand": p.brand.toLowerCase(), "data-price": p.price, "data-rating": 0, "data-stock": p.inStock ? 1 : 0,
        "data-added": index, "data-popularity": 0, "data-search": [p.name, p.brand, p.categoryName, p.highlight, p.blurb].join(" ") });
      $item.append(cardHtml(p));
      $catalogGrid.append($item);
    });
  }
  $(".product-card[data-product-id], .deal-card[data-product-id]").each(function () {
    var p = findProduct($(this).attr("data-product-id"));
    if (p && !$(this).closest("#shopGrid").length) $(this).replaceWith(cardHtml(p));
  });
  $("[data-featured-catalog]").each(function () {
    var $featured = $(this);
    var p = findProduct($featured.attr("data-featured-catalog"));
    if (!p) { $featured.hide(); return; }
    var image = $featured.attr("data-featured-image") || p.image;
    $featured.attr({ "data-product-id": p.id, "data-name": p.name, "data-price": p.price, "data-image": p.image });
    $featured.find("[data-featured-content]").html(
      '<a class="deal-media" href="' + escapeHtml(detailUrl(p)) + '"><img src="' + escapeHtml(image) +
      '" alt="' + escapeHtml(p.name) + '" width="800" height="800"></a>' +
      '<div class="deal-info"><h3 class="deal-title"><a href="' + escapeHtml(detailUrl(p)) + '">' +
      escapeHtml(p.name) + '</a></h3><div class="product-price deal-price"><span class="price">' + money(p.price) + '</span>' +
      (p.oldPrice ? '<del>' + money(p.oldPrice) + '</del>' : '') + '</div>' +
      '<p class="deal-availability">' + (p.inStock ? 'In stock' : 'Sold out') + '</p>' +
      '<button class="featured-deal-add" type="button" data-add-to-cart' + (p.inStock ? '' : ' disabled') +
      '><i class="bi bi-bag-plus" aria-hidden="true"></i> Add to cart</button></div>'
    );
  });
  $("[data-catalog-bundle]").each(function () {
    var $bundle = $(this);
    var list = String($bundle.attr("data-catalog-bundle")).split(",").map(function (category) {
      return CATALOG.find(function (p) { return p.category === category && p.inStock; });
    }).filter(Boolean);
    $("<h3>", { text: $bundle.attr("data-bundle-title") }).appendTo($bundle);
    var $items = $("<ul>", { class: "bundle-list" }).appendTo($bundle);
    list.forEach(function (p) {
      $("<li>").append($("<a>", { href: detailUrl(p), text: p.name })).appendTo($items);
    });
    var total = list.reduce(function (sum, p) { return sum + p.price; }, 0);
    $("<p>", { class: "product-price", text: money(total) }).appendTo($bundle);
    $("<button>", { type: "button", class: "btn btn-primary w-100", text: "Add collection to cart" })
      .prop("disabled", !list.length).on("click", function () {
        list.forEach(function (p) { window.VantaraCart.addProduct(p.id); });
        openMiniCart();
      }).appendTo($bundle);
  });
  var $brandPage = $("#catalogBrands");
  brands.forEach(function (brand) {
    if (!$brandPage.length) return;
    var list = CATALOG.filter(function (p) { return p.brand === brand; });
    var $col = $("<div>", { class: "col-md-6 col-xl-3" });
    var $card = $("<article>", { class: "brand-card" }).appendTo($col);
    $("<h2>", { class: "h4", text: brand }).appendTo($card);
    var $thumbs = $("<ul>", { class: "brand-thumbs" }).appendTo($card);
    list.slice(0, 3).forEach(function (p) {
      var $a = $("<a>", { href: detailUrl(p), "aria-label": p.name });
      $("<img>", { src: p.image, alt: "", width: 800, height: 800 }).appendTo($a);
      $("<li>").append($a).appendTo($thumbs);
    });
    $("<a>", { class: "link-arrow", href: "shop.html?brand=" + encodeURIComponent(brand.toLowerCase()), text: "Shop " + brand }).appendTo($card);
    $brandPage.append($col);
  });
  if (document.querySelector("main") && (CATALOG.length && document.querySelector("#shopGrid, .product-card, #productSummary, #cartPage, #catalogBrands"))) {
    $("<p>", { class: "catalog-demo-note container text-muted", text: "Prices and availability are illustrative demo data." })
      .prependTo("main");
  }
  var $grid = $("#shopGrid");
  if ($grid.length) {
    var $form = $("#filterForm");
    var $items = $grid.children("[data-shop-item]");
    var pageSize = parseInt($grid.attr("data-page-size"), 10) || 12;
    var pages = 1;
    var query = "";
    var room = "";
    var $range = $form.find("[data-price-range]");
    var priceMax = parseInt($range.attr("data-max"), 10) || 0;
    var $rangeMin = $range.find("[data-range-min]");
    var $rangeMax = $range.find("[data-range-max]");
    var $numMin = $range.find("[data-price-min]");
    var $numMax = $range.find("[data-price-max]");
    var labels = {};
    $form.find("input[type='checkbox'], input[type='radio']").each(function () {
      var $label = $form.find("label[for='" + this.id + "']");
      labels[this.name + ":" + this.value] = window.VantaraI18n.originalText($label[0]);
    });

    $items.each(function (index) { $(this).attr("data-index", index); });

    // Extra checkbox groups (brand, offer...) match the item's data-[name] attribute
    var BUILT_IN = ["category", "color", "material", "rating", "stock"];
    var extraGroups = [];
    $form.find("input[type='checkbox']").each(function () {
      if (this.name && BUILT_IN.indexOf(this.name) === -1 && extraGroups.indexOf(this.name) === -1) extraGroups.push(this.name);
    });
    var listGroups = ["category", "color", "material"].concat(extraGroups);
    var defaultTitle = window.VantaraI18n.originalText($("[data-shop-title]").first()[0]);

    var checked = function (name) {
      return $form.find("input[name='" + name + "']:checked").map(function () { return this.value; }).get();
    };

    var syncRange = function (source) {
      var low = parseInt($rangeMin.val(), 10);
      var high = parseInt($rangeMax.val(), 10);
      if (source === "number") {
        low = Math.max(0, Math.min(priceMax, parseInt($numMin.val(), 10) || 0));
        high = Math.max(0, Math.min(priceMax, parseInt($numMax.val(), 10) || priceMax));
      }
      if (low > high) {
        if (source === "min") { high = low; } else { low = high; }
      }
      $rangeMin.val(low);
      $rangeMax.val(high);
      $numMin.val(low);
      $numMax.val(high);
      $range.find("[data-range-fill]").css({ left: (low / priceMax * 100) + "%", width: ((high - low) / priceMax * 100) + "%" });
    };

    var state = function () {
      return {
        categories: checked("category"),
        colors: checked("color"),
        materials: checked("material"),
        min: parseInt($rangeMin.val(), 10) || 0,
        max: parseInt($rangeMax.val(), 10) || priceMax,
        rating: parseFloat(checked("rating")[0] || 0),
        stock: $form.find("[name='stock']").is(":checked"),
        extra: extraGroups.map(function (name) { return { name: name, values: checked(name) }; }),
        sort: $("[data-shop-sort]").val() || "featured"
      };
    };

    var applyFilters = function (resetPages) {
      if (resetPages) pages = 1;
      var s = state();
      var words = query ? normalizeSearch(query).split(/\s+/) : [];
      var matched = [];
      var hidden = [];

      $items.each(function () {
        var $item = $(this);
        var colors = ($item.attr("data-colors") || "").split(" ");
        var price = parseFloat($item.attr("data-price"));
        var cardId = $item.find("[data-product-id]").first().attr("data-product-id");
        var product = findProduct(cardId);
        var search = normalizeSearch(($item.attr("data-search") || "") + " " +
          (product ? window.VantaraI18n.searchText(product.categoryName) : ""));
        var ok = (!s.categories.length || s.categories.indexOf($item.attr("data-category")) !== -1) &&
          (!s.colors.length || s.colors.some(function (c) { return colors.indexOf(c) !== -1; })) &&
          (!s.materials.length || s.materials.indexOf($item.attr("data-material")) !== -1) &&
          price >= s.min && price <= s.max &&
          parseFloat($item.attr("data-rating")) >= s.rating &&
          (!s.stock || $item.attr("data-stock") === "1") &&
          (!room || $item.attr("data-room") === room) &&
          s.extra.every(function (group) {
            if (!group.values.length) return true;
            var own = ($item.attr("data-" + group.name) || "").split(" ");
            return group.values.some(function (v) { return own.indexOf(v) !== -1; });
          }) &&
          words.every(function (word) { return search.indexOf(word) !== -1; });
        (ok ? matched : hidden).push(this);
      });

      var num = function (el, attr) { return parseFloat(el.getAttribute(attr)); };
      var sorters = {
        featured: function (a, b) { return num(a, "data-index") - num(b, "data-index"); },
        newest: function (a, b) { return num(b, "data-added") - num(a, "data-added"); },
        "price-asc": function (a, b) { return num(a, "data-price") - num(b, "data-price"); },
        "price-desc": function (a, b) { return num(b, "data-price") - num(a, "data-price"); },
        rating: function (a, b) { return num(b, "data-rating") - num(a, "data-rating") || num(b, "data-popularity") - num(a, "data-popularity"); }
      };
      matched.sort(sorters[s.sort] || sorters.featured);
      $grid.append(matched).append(hidden);

      var visible = Math.min(matched.length, pages * pageSize);
      $(matched).each(function (i) { $(this).toggleClass("is-hidden", i >= visible); });
      $(hidden).addClass("is-hidden");

      $("[data-result-count]").text(matched.length);
      $("[data-visible-count]").text(visible);
      $("[data-shop-empty]").prop("hidden", matched.length > 0);
      $("[data-shop-more]").prop("hidden", matched.length === 0).toggleClass("is-done", visible >= matched.length)
        .find("[data-more-bar]").css("width", (matched.length ? visible / matched.length * 100 : 0) + "%");

      // Title & active filter chips
      var title = defaultTitle || "Shop all";
      var picked = s.extra.filter(function (group) { return group.values.length; });
      if (query) {
        title = "Results for \u201c" + query + "\u201d";
      } else if (room && !s.categories.length) {
        title = ROOMS[room];
      } else if (s.categories.length === 1) {
        title = labels["category:" + s.categories[0]] || title;
      } else if (!s.categories.length && picked.length === 1 && picked[0].values.length === 1) {
        title = labels[picked[0].name + ":" + picked[0].values[0]] || title;
      }
      $("[data-shop-title]").text(title);

      var chips = [];
      var chip = function (type, value, text) {
        chips.push('<li><button class="filter-chip" type="button" data-chip-type="' + type + '" data-chip-value="' + escapeHtml(value) + '">' +
          escapeHtml(text) + ' <i class="bi bi-x" aria-hidden="true"></i><span class="visually-hidden"> (remove filter)</span></button></li>');
      };
      if (query) chip("q", query, "\u201c" + query + "\u201d");
      if (room) chip("room", room, ROOMS[room]);
      $.each(listGroups, function (_, name) {
        $.each(checked(name), function (_, value) { chip(name, value, labels[name + ":" + value] || value); });
      });
      if (s.min > 0 || s.max < priceMax) chip("price", "", money(s.min) + " - " + money(s.max));
      if (s.rating) chip("rating", "", s.rating + "+ stars");
      if (s.stock) chip("stock", "", "In stock");
      if (chips.length > 1) chips.push('<li><button class="filter-chip filter-chip-clear" type="button" data-filter-reset>Clear all</button></li>');
      $("[data-active-filters]").html(chips.join(""));

      $(".cat-pill").each(function () {
        var match = /category=([\w-]+)/.exec($(this).attr("href") || "");
        $(this).toggleClass("active", !!match && s.categories.length === 1 && s.categories[0] === match[1]);
      });

      // Keep the address bar in sync, so the filtered page can be shared
      if (window.history && window.history.replaceState) {
        var params = new URLSearchParams();
        if (query) params.set("q", query);
        if (room) params.set("room", room);
        if (s.categories.length) params.set("category", s.categories.join(","));
        s.extra.forEach(function (group) { if (group.values.length) params.set(group.name, group.values.join(",")); });
        if (s.sort !== "featured") params.set("sort", s.sort);
        var search = params.toString();
        window.history.replaceState(null, "", window.location.pathname + (search ? "?" + search : "") + window.location.hash);
      }
    };

    // Read filters from the address (shop.html?category=sofas&q=oak&sort=newest)
    var params = new URLSearchParams(window.location.search);
    query = (params.get("q") || "").trim();
    room = ROOMS[params.get("room")] ? params.get("room") : "";
    $.each(["category"].concat(extraGroups), function (_, name) {
      $.each((params.get(name) || "").split(","), function (_, value) {
        if (value) $form.find("input[name='" + name + "'][value='" + value.replace(/[^\w-]/g, "") + "']").prop("checked", true);
      });
    });
    if (params.get("sort")) $("[data-shop-sort]").val(params.get("sort").replace(/[^\w-]/g, ""));
    if (!$("[data-shop-sort]").val()) $("[data-shop-sort]").val("featured");
    if (query) $searchInput.val(query);

    syncRange();
    applyFilters(true);

    var debouncedApply = debounce(function () { applyFilters(true); }, 200);
    $form.on("change", "input:not([type='range']):not([type='number'])", function () { applyFilters(true); });
    $rangeMin.on("input", function () { syncRange("min"); debouncedApply(); });
    $rangeMax.on("input", function () { syncRange("max"); debouncedApply(); });
    $numMin.add($numMax).on("change", function () { syncRange("number"); applyFilters(true); });
    $form.on("submit", function (event) { event.preventDefault(); });
    $form.on("reset", function () {
      setTimeout(function () {
        query = "";
        room = "";
        syncRange();
        applyFilters(true);
      }, 0);
    });
    $(document).on("click", "[data-filter-reset]:not([type='reset'])", function () { $form[0].reset(); });
    $("[data-shop-sort]").on("change", function () { applyFilters(false); });
    $("[data-load-more]").on("click", function () {
      pages++;
      applyFilters(false);
    });

    $(document).on("click", "[data-chip-type]", function () {
      var type = $(this).attr("data-chip-type");
      var value = $(this).attr("data-chip-value");
      if (type === "q") query = "";
      if (type === "room") room = "";
      if (type === "price") { $rangeMin.val(0); $rangeMax.val(priceMax); syncRange(); }
      if (type === "rating") $form.find("#f-rate-all").prop("checked", true);
      if (type === "stock") $form.find("[name='stock']").prop("checked", false);
      if (listGroups.indexOf(type) !== -1) {
        $form.find("input[name='" + type + "'][value='" + value + "']").prop("checked", false);
      }
      applyFilters(true);
    });

    $(".view-toggle [data-view]").on("click", function () {
      var view = $(this).attr("data-view");
      $(this).addClass("active").attr("aria-pressed", "true").siblings().removeClass("active").attr("aria-pressed", "false");
      $grid.toggleClass("is-list", view === "list");
    });
  }

  /* ----------------------------------------------------------------
   * 11. Product page
   * -------------------------------------------------------------- */
  var $summary = $("#productSummary");
  if ($summary.length) {
    var gallery = null;

    // Image gallery with thumbnails
    if (typeof window.Swiper === "function" && document.getElementById("galleryMain")) {
      var thumbs = new window.Swiper("#galleryThumbs", {
        slidesPerView: "auto",
        spaceBetween: 12,
        watchSlidesProgress: true,
        direction: "horizontal",
        breakpoints: { 992: { direction: "vertical" } }
      });
      gallery = new window.Swiper("#galleryMain", {
        spaceBetween: 10,
        speed: 500,
        keyboard: { enabled: true, onlyInViewport: true },
        navigation: { prevEl: ".gallery-prev", nextEl: ".gallery-next", addIcons: false },
        thumbs: { swiper: thumbs }
      });
    }

    // Hover zoom (mouse only)
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      $(document).on("mousemove", ".zoom-frame", function (event) {
        var box = this.getBoundingClientRect();
        var x = (event.clientX - box.left) / box.width * 100;
        var y = (event.clientY - box.top) / box.height * 100;
        $(this).addClass("is-zoomed").find("img").css("transform-origin", x + "% " + y + "%");
      }).on("mouseleave", ".zoom-frame", function () {
        $(this).removeClass("is-zoomed");
      });
    }

    // Options: color, fabric, size. data-price-add adds an amount;
    // data-price-factor="0.85" takes a share off (subscribe & save 15%).
    var updatePrice = function () {
      var base = parseFloat($summary.attr("data-base-price")) || 0;
      var old = parseFloat($summary.attr("data-old-price")) || 0;
      var extra = 0;
      var factor = 1;
      $summary.find("[data-option].is-active[data-price-add]").each(function () {
        extra += parseFloat($(this).attr("data-price-add")) || 0;
      });
      $summary.find("[data-option].is-active[data-price-factor]").each(function () {
        factor *= parseFloat($(this).attr("data-price-factor")) || 1;
      });
      var price = Math.round((base + extra) * factor * 100) / 100;
      var variant = $summary.find("[data-option-group]").map(function () {
        return $(this).find("[data-option].is-active").attr("data-value");
      }).get().join(" / ");
      $summary.attr({ "data-price": price, "data-variant": variant });
      $("[data-price-display]").text(money(price));
      // Monthly price: <span data-monthly-display data-months="12">
      $("[data-monthly-display]").each(function () {
        var months = parseInt($(this).attr("data-months"), 10) || 12;
        $(this).text(money(Math.ceil(price / months * 100) / 100));
      });
      $("[data-sticky-variant]").text(variant);
      // Crossed-out price: the old price, or the full price while a factor applies
      var compare = old ? old + extra : (factor < 1 ? base + extra : 0);
      if (compare) {
        $("[data-old-price-display]").html('<span class="visually-hidden">Was </span>' + money(compare));
        $("[data-save-display]").text("Save " + money(Math.round((compare - price) * 100) / 100));
      }
      $("[data-old-price-display], [data-save-display]").prop("hidden", !compare);
    };

    $summary.find("[role='radiogroup']").each(function () {
      $(this).find("[role='radio']").each(function () {
        $(this).attr("tabindex", $(this).hasClass("is-active") ? "0" : "-1");
      });
    });

    $summary.on("click", "[data-option]", function () {
      var $option = $(this);
      var $group = $option.closest("[data-option-group]");
      selectRadio($option);
      $group.find("[data-option-value]").text($option.attr("data-value"));
      var image = $option.attr("data-image");
      if (image) {
        var $first = $(".gallery-main .swiper-slide").first();
        $first.find("img").attr("src", image);
        $first.find(".zoom-frame").attr("href", image);
        $(".gallery-thumbs .swiper-slide").first().find("img").attr("src", image);
        $("[data-sticky-image]").attr("src", image);
        $summary.attr("data-image", image);
        if (gallery) gallery.slideTo(0);
      }
      updatePrice();
    });
    updatePrice();

    // Buy it now: add to cart, then go to checkout
    $summary.on("click", "[data-buy-now]", function () {
      var qty = parseInt($summary.find("[data-qty-input]").val(), 10) || 1;
      addFrom($summary, qty);
      window.location.href = "checkout.html";
    });

    // Delivery estimate from today: data-delivery-min / data-delivery-max in days (default 14 - 21)
    var $delivery = $("[data-delivery-date]");
    if ($delivery.length) {
      var format = function (days) {
        var date = new Date(Date.now() + days * 86400000);
        return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      };
      $delivery.each(function () {
        var low = parseInt($(this).attr("data-delivery-min"), 10) || 14;
        var high = parseInt($(this).attr("data-delivery-max"), 10) || 21;
        $(this).text(low === high ? format(low) : format(low) + " - " + format(high));
      });
    }


    // Sticky add-to-cart bar after the buy buttons scroll away
    var $sticky = $("[data-sticky-buy]");
    var buyRow = document.getElementById("buyRow");
    if ($sticky.length && buyRow && "IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var show = !entry.isIntersecting && entry.boundingClientRect.top < 0;
          $sticky.toggleClass("is-visible", show).attr("aria-hidden", String(!show));
          $sticky.find("[data-sticky-add]").attr("tabindex", show ? "0" : "-1");
          $("body").toggleClass("has-sticky-buy", show);
        });
      }).observe(buyRow);
      $sticky.on("click", "[data-sticky-add]", function () {
        $summary.find("[data-add-to-cart]").first().trigger("click");
      });
    }
  }

  // Frequently bought together and routine builders ([data-bundle]), on any page
  function initBundle($bundle) {
    var update = function () {
      var total = 0;
      var count = 0;
      $bundle.find("[data-bundle-check]").each(function () {
        $(this).closest(".bundle-item, [data-bundle-item]").toggleClass("is-off", !this.checked);
        if (this.checked) {
          total += parseFloat($(this).attr("data-price")) || 0;
          count++;
        }
      });
      $bundle.find("[data-bundle-total]").text(money(total));
      $bundle.find("[data-bundle-count]").text(count);
      $bundle.find("[data-bundle-add]").prop("disabled", count === 0);
    };
    $bundle.on("change", "[data-bundle-check]", update);
    $bundle.on("click", "[data-bundle-add]", function () {
      var count = 0;
      $bundle.find("[data-bundle-check]:checked").each(function () {
        if (addFrom($(this).closest("[data-product-id]"), 1)) count++;
      });
      notify({ title: count + (count === 1 ? " item" : " items") + " added to your cart", action: { label: "View cart", cart: true } });
    });
    update();
  }
  $("[data-bundle]").each(function () { initBundle($(this)); });

  // Links and buttons that open a tab anywhere on the page:
  // <a href="#productTabs" data-open-tab="#tab-reviews"> or <button type="button" data-open-tab="#devices">
  $(document).on("click", "[data-open-tab]", function () {
    var button = document.querySelector("[data-bs-toggle][data-bs-target='" + $(this).attr("data-open-tab") + "']");
    if (button && window.bootstrap) window.bootstrap.Tab.getOrCreateInstance(button).show();
  });

  /* ----------------------------------------------------------------
   * 12. Recently viewed
   * Saved when a product page or a quick view is opened.
   * -------------------------------------------------------------- */
  function recordRecent(id) {
    if (!id) return;
    var list = read(KEYS.recent).filter(function (entry) { return entry !== id; });
    list.unshift(id);
    write(KEYS.recent, list.slice(0, 12));
  }

  var $recent = $("[data-recently-viewed]");
  if ($recent.length) {
    var current = $summary.attr("data-product-id");
    var recentProducts = read(KEYS.recent).filter(function (id) { return id !== current; })
      .map(findProduct).filter(Boolean).slice(0, 6);
    if (recentProducts.length) {
      $recent.find("[data-recent-list]").html(recentProducts.map(function (product) {
        return '<div class="col"><a class="recent-card" href="' + escapeHtml(detailUrl(product)) + '">' +
          '<img src="' + escapeHtml(product.image) + '" alt="" ' + IMG_SIZE + ' loading="lazy">' +
          '<span class="recent-name">' + escapeHtml(product.name) + '</span><span class="recent-price">' + money(product.price) + "</span></a></div>";
      }).join(""));
      $recent.prop("hidden", false);
    }
  }
  if ($summary.length) recordRecent($summary.attr("data-product-id"));

  /* ----------------------------------------------------------------
   * 13. Totals & discount codes
   * The summary box ([data-summary]) holds the settings:
   * data-tax-rate="0.08" data-shipping-price="49" data-free-shipping="500"
   * -------------------------------------------------------------- */
  var $summaryBox = $("[data-summary]").first();

  function selectedShipping() {
    var $choice = $("input[name='shipping']:checked");
    if (!$choice.length) return null;
    return {
      key: $choice.val(),
      label: $choice.attr("data-label"),
      price: parseFloat($choice.attr("data-price")) || 0,
      freeOver: parseFloat($choice.attr("data-free-over")) || 0,
      orderLabel: $choice.attr("data-order-label") || "" // text for the confirmation page, e.g. "Pick up in store"
    };
  }

  function computeTotals() {
    var subtotal = cartTotal();
    var code = readValue(COUPON_KEY, "");
    var coupon = COUPONS[code];
    var discount = 0;
    if (coupon && (!coupon.min || subtotal >= coupon.min)) {
      discount = coupon.type === "percent" ? subtotal * coupon.value / 100 : Math.min(coupon.value, subtotal);
    }
    discount = Math.round(discount * 100) / 100;
    var afterDiscount = subtotal - discount;
    var method = selectedShipping();
    var shipping;
    if (method) {
      shipping = method.freeOver && afterDiscount >= method.freeOver ? 0 : method.price;
    } else {
      var free = parseFloat($summaryBox.attr("data-free-shipping")) || 0;
      shipping = free && afterDiscount >= free ? 0 : (parseFloat($summaryBox.attr("data-shipping-price")) || 0);
    }
    if (!cart.length) shipping = 0;
    var tax = Math.round(afterDiscount * (parseFloat($summaryBox.attr("data-tax-rate")) || 0) * 100) / 100;
    return {
      subtotal: subtotal,
      discount: discount,
      coupon: discount ? code : "",
      shipping: shipping,
      method: method ? method.label : "",
      tax: tax,
      total: Math.round((afterDiscount + shipping + tax) * 100) / 100
    };
  }

  function renderSummary() {
    if (!$summaryBox.length) return;
    var t = computeTotals();
    $("[data-sum-subtotal]").text(money(t.subtotal));
    $("[data-sum-discount-row]").prop("hidden", !t.discount);
    $("[data-sum-discount]").text("-" + money(t.discount));
    $("[data-sum-coupon]").text(t.coupon);
    $("[data-sum-shipping]").text(t.shipping ? money(t.shipping) : "Free");
    $("[data-sum-method]").text(t.method ? "(" + t.method + ")" : "");
    $("[data-sum-tax]").text(money(t.tax));
    $("[data-sum-total]").text(money(t.total));

    // Free delivery progress (cart page)
    var free = parseFloat($summaryBox.attr("data-free-shipping")) || 0;
    var left = Math.max(0, free - (t.subtotal - t.discount));
    $("[data-summary-progress]").toggleClass("is-free", left === 0);
    $("[data-summary-progress-text]").html(left > 0
      ? "Spend <strong>" + money(left) + "</strong> more for free " + SHIP_WORD
      : "Your order qualifies for <strong>free " + SHIP_WORD + "</strong>");
    $("[data-summary-progress-bar]").css("width", (free ? Math.min(100, (t.subtotal - t.discount) / free * 100) : 100) + "%");
    $("[data-standard-price]").text(left === 0 ? "Free" : money(parseFloat($summaryBox.attr("data-shipping-price")) || 0));
  }

  function couponMessage(text, state) {
    $("[data-coupon-note]").html(text).removeClass("is-error is-success").addClass(state ? "is-" + state : "");
  }

  function applyCoupon($box) {
    var code = String($box.find("[data-coupon-input]").val() || "").trim().toUpperCase();
    var coupon = COUPONS[code];
    if (!code) {
      couponMessage("Please enter a discount code.", "error");
    } else if (!coupon) {
      couponMessage("Sorry, <strong>" + escapeHtml(code) + "</strong> is not a valid code.", "error");
    } else if (coupon.min && cartTotal() < coupon.min) {
      couponMessage("<strong>" + code + "</strong> needs an order of " + money(coupon.min) + " or more.", "error");
    } else {
      writeValue(COUPON_KEY, code);
      $("[data-coupon-input]").val("");
      couponMessage("Code <strong>" + code + "</strong> applied: " + coupon.text + ".", "success");
      renderSummary();
    }
  }

  $(document).on("click", "[data-coupon-apply]", function () {
    applyCoupon($(this).closest("[data-coupon-box]"));
  });

  $(document).on("keydown", "[data-coupon-input]", function (event) {
    if (event.key === "Enter") {
      event.preventDefault(); // inside the checkout form: do not submit the order
      applyCoupon($(this).closest("[data-coupon-box]"));
    }
  });

  $(document).on("click", "[data-coupon-remove]", function () {
    writeValue(COUPON_KEY, null);
    couponMessage("Discount code removed.", "");
    renderSummary();
  });

  if ($summaryBox.length && COUPONS[readValue(COUPON_KEY, "")]) {
    var savedCode = readValue(COUPON_KEY, "");
    couponMessage("Code <strong>" + savedCode + "</strong> applied: " + COUPONS[savedCode].text + ".", "success");
  }

  // Line items for the checkout and order summaries
  function summaryItemHtml(item) {
    return '<li class="summary-item">' +
      '<span class="summary-thumb"><img src="' + escapeHtml(item.image) + '" alt="" ' + IMG_SIZE + '><span class="summary-qty">' + item.qty + '</span></span>' +
      '<span class="summary-info"><strong>' + escapeHtml(item.name) + "</strong>" +
      (item.variant ? "<small>" + escapeHtml(item.variant) + "</small>" : "") +
      '<span class="visually-hidden">Quantity: ' + item.qty + "</span></span>" +
      '<span class="summary-price">' + money(item.price * item.qty) + "</span></li>";
  }

  /* ----------------------------------------------------------------
   * 14. Cart page
   * -------------------------------------------------------------- */
  var $cartPage = $("#cartPage");

  function cartLineHtml(item) {
    var name = escapeHtml(item.name);
    return '<li class="cart-line" data-key="' + escapeHtml(item.key) + '">' +
      '<div class="cart-product">' +
        '<a class="cart-thumb" href="' + escapeHtml(item.url) + '" tabindex="-1" aria-hidden="true"><img src="' + escapeHtml(item.image) + '" alt="" ' + IMG_SIZE + '></a>' +
        "<div>" +
          '<a class="cart-name" href="' + escapeHtml(item.url) + '">' + name + "</a>" +
          (item.variant ? '<span class="cart-variant">' + escapeHtml(item.variant) + "</span>" : "") +
          '<span class="cart-unit">' + money(item.price) + " each</span>" +
          '<button class="cart-remove" type="button" data-cart-remove aria-label="Remove ' + name + '"><i class="bi bi-trash3" aria-hidden="true"></i> Remove</button>' +
        "</div>" +
      "</div>" +
      '<div class="cart-price">' + money(item.price) + "</div>" +
      '<div class="cart-qty"><div class="qty qty-sm">' +
        '<button type="button" data-qty-minus aria-label="Decrease quantity of ' + name + '"><i class="bi bi-dash" aria-hidden="true"></i></button>' +
        '<input type="number" value="' + item.qty + '" min="1" max="99" inputmode="numeric" aria-label="Quantity of ' + name + '" data-qty-input data-cart-qty>' +
        '<button type="button" data-qty-plus aria-label="Increase quantity of ' + name + '"><i class="bi bi-plus" aria-hidden="true"></i></button>' +
      "</div></div>" +
      '<div class="cart-total">' + money(item.price * item.qty) + "</div>" +
      "</li>";
  }

  function renderCartViews() {
    var empty = cart.length === 0;
    $("[data-cart-view]").prop("hidden", empty);
    $("[data-cart-empty-view]").prop("hidden", !empty);
    $cartPage.find("[data-cart-lines]").html(cart.map(cartLineHtml).join(""));
    $("[data-summary-items]").html(cart.map(summaryItemHtml).join(""));
    renderSummary();
  }

  $(document).on("vantara:cart", function () {
    if ($cartPage.length || $("#checkoutForm").length) renderCartViews();
  });

  $(document).on("click", "[data-cart-clear]", function () {
    var previous = cart.slice();
    cart = [];
    saveCart();
    notify({ title: "Your cart was cleared", action: { label: "Undo", undo: function () { cart = previous; saveCart(); } } });
  });

  // Order note is kept until the order is placed
  var $note = $("[data-order-note]");
  if ($note.length) {
    $note.val(readValue(NOTE_KEY, ""));
    if ($note.val()) $("#orderNote").addClass("show");
    $note.on("input", debounce(function () { writeValue(NOTE_KEY, $note.val() || null); }, 300));
  }

  /* ----------------------------------------------------------------
   * 15. Checkout
   * Three steps; each step is checked before the next one opens.
   * With data-demo-checkout the order is saved in the browser and
   * order-success.html opens. Without it, the form is sent to "action".
   * -------------------------------------------------------------- */
  var $checkout = $("#checkoutForm");
  if ($checkout.length) {
    var currentStep = 1;
    var maxStep = 1;
    var $steps = $checkout.find("[data-step]");

    var showStep = function (step, focus) {
      currentStep = step;
      maxStep = Math.max(maxStep, step);
      $steps.each(function () {
        var active = parseInt($(this).attr("data-step"), 10) === step;
        $(this).prop("hidden", !active).toggleClass("is-active", active);
      });
      $checkout.find("[data-step-link]").each(function () {
        var n = parseInt($(this).attr("data-step-link"), 10);
        $(this).toggleClass("is-active", n === step).toggleClass("is-done", n < step)
          .prop("disabled", n > maxStep).attr("aria-current", n === step ? "step" : null);
      });
      if (focus) {
        var rootStyle = getComputedStyle(document.documentElement);
        var offset = parseInt(rootStyle.getPropertyValue("--sticky-top"), 10) || parseInt(rootStyle.getPropertyValue("--header-height"), 10) || 80;
        var top = $checkout.offset().top - offset - 24;
        if ($(window).scrollTop() > top) window.scrollTo({ top: top, behavior: "smooth" });
        $steps.filter("[data-step='" + step + "']").find(".step-title").attr("tabindex", "-1").trigger("focus");
      }
    };

    var stepIsValid = function (step) {
      var $fieldset = $steps.filter("[data-step='" + step + "']");
      var valid = true;
      $fieldset.find("input, select, textarea").each(function () {
        if (!this.checkValidity()) valid = false;
      });
      $fieldset.addClass("was-validated");
      if (!valid) $fieldset.find(":invalid").first().trigger("focus");
      return valid;
    };

    $checkout.on("click", "[data-step-next]", function () {
      if (stepIsValid(currentStep)) showStep(currentStep + 1, true);
    });
    $checkout.on("click", "[data-step-prev]", function () { showStep(currentStep - 1, true); });
    $checkout.on("click", "[data-step-link]", function () {
      var step = parseInt($(this).attr("data-step-link"), 10);
      if (step <= maxStep) showStep(step, true);
    });

    // Delivery method changes the totals
    $checkout.on("change", "input[name='shipping']", renderSummary);

    // Free samples: <div data-sample-picker data-pick-limit="2"> with checkboxes.
    // When the limit is reached the other boxes are disabled.
    var updatePicks = function () {
      $checkout.find("[data-pick-limit]").each(function () {
        var $group = $(this);
        var limit = parseInt($group.attr("data-pick-limit"), 10) || 1;
        var picked = $group.find("input[type='checkbox']:checked").length;
        $group.find("input[type='checkbox']").each(function () {
          var off = !this.checked && picked >= limit;
          $(this).prop("disabled", off).closest("label").toggleClass("is-disabled", off);
        });
        $group.find("[data-pick-count]").text(picked);
      });
    };
    $checkout.on("change", "[data-pick-limit] input[type='checkbox']", updatePicks);
    updatePicks();

    // Payment method: show the right panel; card fields are required only for cards
    var updatePayment = function () {
      var method = $checkout.find("input[name='payment']:checked").val();
      $checkout.find("[data-payment-panel]").each(function () {
        var active = $(this).attr("data-payment-panel") === method;
        $(this).prop("hidden", !active);
        $(this).find("input").prop("required", active);
      });
    };
    $checkout.on("change", "input[name='payment']", updatePayment);
    updatePayment();

    // Billing address
    var updateBilling = function () {
      var same = $checkout.find("[data-same-billing]").is(":checked");
      $checkout.find("[data-billing-fields]").prop("hidden", same).find("input").prop("required", !same);
    };
    $checkout.on("change", "[data-same-billing]", updateBilling);
    updateBilling();

    // Friendly card formatting: 1234 5678 9012 3456 and MM / YY
    $checkout.on("input", "[data-card-number]", function () {
      var digits = this.value.replace(/\D/g, "").slice(0, 19);
      this.value = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
    });
    $checkout.on("input", "[data-card-expiry]", function (event) {
      var digits = this.value.replace(/\D/g, "").slice(0, 4);
      var deleting = event.originalEvent && event.originalEvent.inputType === "deleteContentBackward";
      this.value = digits.length > 2 || (digits.length === 2 && !deleting) ? digits.slice(0, 2) + " / " + digits.slice(2) : digits;
    });

    $checkout.on("submit", function (event) {
      for (var step = 1; step <= $steps.length; step++) {
        if (!stepIsValid(step)) {
          event.preventDefault();
          showStep(step, true);
          return;
        }
      }
      if (!cart.length) {
        event.preventDefault();
        return;
      }
      var field = function (name) { return String($checkout.find("[name='" + name + "']").val() || "").trim(); };
      var totals = computeTotals();
      var method = selectedShipping();
      var payment = $checkout.find("input[name='payment']:checked");
      var order = {
        number: "VT-" + (100000 + Math.floor(Math.random() * 900000)),
        date: new Date().toISOString(),
        firstName: field("firstName"),
        email: field("email"),
        address: [field("firstName") + " " + field("lastName"), field("address"), field("address2"),
          field("city") + (field("state") ? ", " + field("state") : "") + " " + field("zip"),
          window.VantaraI18n.originalText($checkout.find("[name='country'] option:selected")[0])].filter(Boolean),
        shipping: method ? (method.orderLabel || method.label + " delivery") : "",
        payment: payment.attr("data-label") || "",
        samples: $checkout.find("[data-sample-picker] input:checked").map(function () {
          return $(this).attr("data-name") || this.value;
        }).get(),
        note: readValue(NOTE_KEY, ""),
        items: cart.slice(),
        totals: totals
      };
      writeValue(ORDER_KEY, order);
      if ($checkout.is("[data-demo-checkout]")) {
        event.preventDefault();
        cart = [];
        saveCart();
        writeValue(COUPON_KEY, null);
        writeValue(NOTE_KEY, null);
        window.location.href = $checkout.attr("action") || "order-success.html";
      }
    });

    showStep(1, false);
  }

  /* ----------------------------------------------------------------
   * 16. Order confirmation
   * -------------------------------------------------------------- */
  var $success = $("#orderSuccess");
  if ($success.length) {
    var order = readValue(ORDER_KEY, null);
    if (!order || !order.items) {
      // Opened directly: show a sample order so the page never looks empty
      var sample = CATALOG.slice(0, 2).map(function (p, i) {
        return { name: p.name, image: p.image, price: p.price, qty: i + 1, variant: p.colors[0] ? p.colors[0].name : "" };
      });
      var sampleSubtotal = sample.reduce(function (sum, item) { return sum + item.price * item.qty; }, 0);
      order = {
        number: "VT-284519", firstName: "Jane", email: "jane@example.com",
        address: ["Jane Cooper", "48 Mercer Street", "New York, NY 10013", "United States"],
        shipping: "Standard delivery", payment: "Card", items: sample,
        totals: { subtotal: sampleSubtotal, discount: 0, shipping: 0, tax: Math.round(sampleSubtotal * 8) / 100, total: Math.round(sampleSubtotal * 108) / 100 }
      };
    }
    $("[data-order-number]").text("#" + order.number);
    $("[data-order-name]").text(order.firstName ? ", " + order.firstName : "");
    $("[data-order-email]").text(order.email || "your email");
    $("[data-order-address]").html(order.address.map(escapeHtml).join("<br>"));
    $("[data-order-shipping]").text(order.shipping);
    $("[data-order-payment]").text(order.payment);
    $("[data-order-items]").html(order.items.map(summaryItemHtml).join(""));
    $("[data-order-subtotal]").text(money(order.totals.subtotal));
    $("[data-order-discount-row]").prop("hidden", !order.totals.discount);
    $("[data-order-discount]").text("-" + money(order.totals.discount));
    $("[data-order-delivery]").text(order.totals.shipping ? money(order.totals.shipping) : "Free");
    $("[data-order-tax]").text(money(order.totals.tax));
    $("[data-order-total]").text(money(order.totals.total));
    // Free samples chosen at checkout
    var samples = order.samples || [];
    $("[data-order-samples]").html(samples.map(function (name) {
      return '<li><i class="bi bi-gift" aria-hidden="true"></i>' + escapeHtml(name) + "</li>";
    }).join(""));
    $("[data-order-samples-box]").prop("hidden", !samples.length);
  }

  /* ----------------------------------------------------------------
   * 17. Wishlist & compare pages
   * -------------------------------------------------------------- */
  // Product card markup, the same as the cards written in the HTML pages
  function cardHtml(p) {
    var name = escapeHtml(p.name);
    var first = p.colors[0] || { name: "", image: p.image };
    var badge = "";
    if (p.badge === "sale" && p.oldPrice) {
      badge = '<span class="badge-tag badge-sale">-' + Math.round((1 - p.price / p.oldPrice) * 100) + "%</span>";
    } else if (p.badge === "new") {
      badge = '<span class="badge-tag badge-new">New</span>';
    } else if (p.badge === "bestseller") {
      badge = '<span class="badge-tag badge-best">Bestseller</span>';
    }
    if (!p.inStock) badge += '<span class="badge-tag badge-soldout">Sold out</span>';
    var swatches = p.colors.map(function (color, i) {
      return '<li><button class="swatch' + (i ? "" : " is-active") + '" type="button" style="--swatch: ' + escapeHtml(color.hex) + '" data-swatch-image="' +
        escapeHtml(color.image) + '" data-swatch-name="' + escapeHtml(color.name) + '" aria-pressed="' + (i ? "false" : "true") + '" aria-label="' + escapeHtml(color.name) + '"></button></li>';
    }).join("");
    return '<article class="product-card" data-product-id="' + escapeHtml(p.id) + '" data-name="' + name + '" data-price="' + p.price +
      '" data-image="' + escapeHtml(first.image) + '" data-url="' + escapeHtml(detailUrl(p)) + '" data-variant="' + escapeHtml(first.name) + '">' +
      '<div class="product-media">' +
        '<a class="product-image" href="' + escapeHtml(detailUrl(p)) + '" tabindex="-1" aria-hidden="true">' +
          '<img class="img-main" src="' + escapeHtml(first.image) + '" alt="" ' + IMG_SIZE + ' loading="lazy">' +
          '<img class="img-hover" src="' + escapeHtml(p.imageAlt) + '" alt="" ' + IMG_SIZE + ' loading="lazy"></a>' +
        '<div class="product-badges">' + badge + "</div>" +
        '<div class="product-tools">' +
          '<button class="tool-btn" type="button" data-wishlist-toggle aria-pressed="false" aria-label="Save ' + name + ' to wishlist"><i class="bi bi-heart" aria-hidden="true"></i></button>' +
          '<button class="tool-btn" type="button" data-quick-view aria-label="Quick view: ' + name + '"><i class="bi bi-eye" aria-hidden="true"></i></button>' +
          (COMPARE_ON ? '<button class="tool-btn" type="button" data-compare-toggle aria-pressed="false" aria-label="Compare ' + name + '"><i class="bi bi-arrow-left-right" aria-hidden="true"></i></button>' : "") +
        "</div>" +
        (p.inStock
          ? '<button class="product-add" type="button" data-add-to-cart><i class="bi bi-bag-plus" aria-hidden="true"></i> Add to cart</button>'
          : '<span class="product-add is-disabled">Sold out</span>') +
      "</div>" +
      '<div class="product-body">' +
        '<p class="product-cat">' + escapeHtml(p.brand || p.categoryName) + "</p>" +
        '<h3 class="product-title"><a href="' + escapeHtml(detailUrl(p)) + '">' + name + "</a></h3>" +
        '<small class="text-muted">Illustrative demo price</small>' +
        '<div class="product-price"><span class="price">' + money(p.price) + "</span>" +
          (p.oldPrice ? ' <del><span class="visually-hidden">Was </span>' + money(p.oldPrice) + "</del>" : "") + "</div>" +
        // One variant only (a single size): no swatch row
        (p.colors.length > 1 ? '<ul class="product-swatches" aria-label="' + escapeHtml(p.variantLabel ? p.variantLabel + "s" : "Colors") + '">' + swatches + "</ul>" : "") +
        (p.highlight ? '<p class="product-specs">' + escapeHtml(p.highlight) + "</p>" : "") +
      "</div></article>";
  }

  function listProducts(name) {
    return lists[name].map(function (entry) { return findProduct(entry.id); }).filter(Boolean);
  }

  function toggleListPage($page, count) {
    $page.find("[data-list-toolbar]").prop("hidden", count === 0);
    $page.find("[data-list-empty]").prop("hidden", count > 0);
  }

  var $wishlistPage = $("#wishlistPage");
  function renderWishlistPage() {
    var products = listProducts("wishlist");
    $("[data-wishlist-total]").text(products.length);
    toggleListPage($wishlistPage, products.length);
    $wishlistPage.find("[data-wishlist-grid]").html(products.map(function (p) {
      return '<div class="col">' + cardHtml(p) + "</div>";
    }).join(""));
    renderLists();
  }

  $(document).on("click", "[data-wishlist-all]", function () {
    var added = 0;
    listProducts("wishlist").forEach(function (p) {
      if (!p.inStock) return;
      addToCart({ id: p.id, name: p.name, price: p.price, image: p.colors[0] ? p.colors[0].image : p.image, url: p.url, variant: p.colors[0] ? p.colors[0].name : "" }, 1);
      added++;
    });
    notify({ title: added + (added === 1 ? " item" : " items") + " added to your cart", action: { label: "View cart", cart: true } });
  });

  $(document).on("click", "[data-list-clear]", function () {
    var name = $(this).attr("data-list-clear");
    var previous = lists[name].slice();
    lists[name] = [];
    write(KEYS[name], lists[name]);
    renderLists();
    $(document).trigger("vantara:lists", [name]);
    notify({ title: (name === "wishlist" ? "Wishlist" : "Compare list") + " cleared", action: { label: "Undo", undo: function () {
      lists[name] = previous;
      write(KEYS[name], previous);
      renderLists();
      $(document).trigger("vantara:lists", [name]);
    } } });
  });

  var $comparePage = $("#comparePage");
  function renderComparePage() {
    var products = listProducts("compare");
    $("[data-compare-total]").text(products.length);
    toggleListPage($comparePage, products.length);
    var $table = $comparePage.find("[data-compare-table]");
    $table.prop("hidden", !products.length);
    if (!products.length) return;

    var head = '<thead><tr><th scope="col"><span class="visually-hidden">Feature</span></th>' + products.map(function (p) {
      var name = escapeHtml(p.name);
      var first = p.colors[0] || { name: "", image: p.image };
      return '<th scope="col"><div class="compare-product" data-product-id="' + escapeHtml(p.id) + '" data-name="' + name + '" data-price="' + p.price +
        '" data-image="' + escapeHtml(first.image) + '" data-url="' + escapeHtml(detailUrl(p)) + '" data-variant="' + escapeHtml(first.name) + '">' +
        '<button class="compare-remove" type="button" data-compare-toggle aria-label="Remove ' + name + ' from compare"><i class="bi bi-x-lg" aria-hidden="true"></i></button>' +
        '<a class="compare-image" href="' + escapeHtml(detailUrl(p)) + '" tabindex="-1" aria-hidden="true"><img src="' + escapeHtml(first.image) + '" alt="" ' + IMG_SIZE + '></a>' +
        '<a class="compare-name" href="' + escapeHtml(detailUrl(p)) + '">' + name + "</a>" +
        '<div class="product-price"><span class="price">' + money(p.price) + "</span>" + (p.oldPrice ? " <del>" + money(p.oldPrice) + "</del>" : "") + "</div>" +
        (p.inStock ? '<button class="btn btn-primary btn-sm w-100" type="button" data-add-to-cart>Add to cart</button>' : '<button class="btn btn-outline-dark btn-sm w-100" type="button" disabled>Sold out</button>') +
        "</div></th>";
    }).join("") + "</tr></thead>";

    var has = function (key) { return products.some(function (p) { return p[key]; }); };
    var rows = [
      ["Category", function (p) { return escapeHtml(p.categoryName); }, function (p) { return p.categoryName; }]
    ];
    if (has("brand")) rows.push(["Brand", function (p) { return escapeHtml(p.brand || ""); }, function (p) { return p.brand; }]);
    if (has("material")) rows.push(["Material", function (p) { return escapeHtml(p.material || ""); }, function (p) { return p.material; }]);
    rows.push(["Colors", function (p) {
      return '<ul class="swatch-list">' + p.colors.map(function (c) {
        return '<li><span class="swatch" style="--swatch: ' + escapeHtml(c.hex) + '" title="' + escapeHtml(c.name) + '"></span></li>';
      }).join("") + '</ul><span class="compare-small">' + p.colors.map(function (c) { return escapeHtml(c.name); }).join(", ") + "</span>";
    }, function (p) { return p.colors.map(function (c) { return c.name; }).join(","); }]);
    if (has("room")) rows.push(["Room", function (p) { return ROOMS[p.room] || ""; }, function (p) { return p.room; }]);
    // Specifications: every spec of the compared products (p.specs = { "Screen": "6.1 in", ... })
    var specNames = [];
    products.forEach(function (p) {
      $.each(p.specs || {}, function (name) { if (specNames.indexOf(name) === -1) specNames.push(name); });
    });
    specNames.forEach(function (name) {
      rows.push([escapeHtml(name), function (p) {
        var value = p.specs && p.specs[name];
        return value == null ? '<span class="compare-none">&ndash;<span class="visually-hidden"> Not listed</span></span>' : escapeHtml(value);
      }, function (p) { return p.specs && p.specs[name] != null ? String(p.specs[name]) : ""; }]);
    });
    rows.push(["Availability", function (p) {
      return p.inStock ? '<span class="stock-status in-stock"><i class="bi bi-check-circle-fill" aria-hidden="true"></i> In stock</span>' : '<span class="stock-status">Sold out</span>';
    }, function (p) { return p.inStock; }]);
    rows.push(["Description", function (p) { return escapeHtml(p.blurb); }, function (p) { return p.blurb; }]);
    var body = "<tbody>" + rows.map(function (row) {
      var values = products.map(row[2]);
      var same = values.every(function (v) { return v === values[0]; });
      return '<tr data-same="' + (same && products.length > 1) + '"><th scope="row">' + row[0] + "</th>" +
        products.map(function (p) { return "<td>" + row[1](p) + "</td>"; }).join("") + "</tr>";
    }).join("") + "</tbody>";
    $table.find("thead, tbody").remove();
    $table.append(head + body)
      .attr("class", "compare-table cols-" + products.length + ($("[data-compare-diff]").is(":checked") ? " only-diff" : ""));
  }

  // Sample comparison: <button type="button" data-compare-preset="id-1,id-2,id-3">
  $(document).on("click", "[data-compare-preset]", function () {
    var picked = String($(this).attr("data-compare-preset")).split(",").map(function (id) { return findProduct(id.trim()); })
      .filter(Boolean).slice(0, COMPARE_MAX);
    lists.compare = picked.map(function (p) {
      return { id: p.id, name: p.name, price: p.price, image: p.colors[0] ? p.colors[0].image : p.image, url: p.url };
    });
    write(KEYS.compare, lists.compare);
    renderLists();
    $(document).trigger("vantara:lists", ["compare"]);
    if (!$comparePage.length) window.location.href = "compare.html";
  });

  $(document).on("change", "[data-compare-diff]", function () {
    $comparePage.find("[data-compare-table]").toggleClass("only-diff", this.checked);
  });

  $(document).on("vantara:lists", function (_, name) {
    if ($wishlistPage.length && name === "wishlist") renderWishlistPage();
    if ($comparePage.length && name === "compare") renderComparePage();
  });

  /* ----------------------------------------------------------------
   * 18. Trade-in estimate (electronics demo, trade-in.html)
   * <div data-trade-in data-bonus="0.1">
   *   radios name="tradeType" (phone, tablet, laptop...)
   *   [data-trade-for="phone tablet"]: shown only for those device types
   *   <select data-trade-model>: options with data-base="520" (best price)
   *   radios [data-trade-storage] and [data-trade-condition] with data-factor
   *   Results: [data-trade-value], [data-trade-bonus], [data-trade-total],
   *   [data-trade-device]; [data-trade-empty] / [data-trade-ready] blocks.
   * Price = best price x storage x condition, rounded to $5.
   * -------------------------------------------------------------- */
  $("[data-trade-in]").each(function () {
    var $tool = $(this);
    var bonusRate = parseFloat($tool.attr("data-bonus")) || 0;

    var update = function () {
      var type = $tool.find("input[name='tradeType']:checked").val() || "";
      $tool.find("[data-trade-for]").each(function () {
        var show = (" " + $(this).attr("data-trade-for") + " ").indexOf(" " + type + " ") !== -1;
        $(this).prop("hidden", !show).find("input, select").prop("disabled", !show);
      });
      var $option = $tool.find("[data-trade-model]:enabled option:selected");
      var base = parseFloat($option.attr("data-base")) || 0;
      var $storages = $tool.find("[data-trade-storage]:enabled");
      var $storage = $storages.filter(":checked");
      var storage = $storages.length ? (parseFloat($storage.attr("data-factor")) || 0) : 1;
      var $condition = $tool.find("[data-trade-condition]:checked");
      var condition = parseFloat($condition.attr("data-factor")) || 0;
      var value = Math.round(base * storage * condition / 5) * 5;
      var bonus = Math.round(value * bonusRate);
      var ready = value > 0;

      $tool.find("[data-trade-value]").text(money(value));
      $tool.find("[data-trade-bonus]").text(money(bonus));
      $tool.find("[data-trade-total]").text(money(value + bonus));
      $tool.find("[data-trade-device]").text(ready ? [$option.text(), $storage.attr("data-label"), $condition.attr("data-label")].filter(Boolean).join(", ") : "");
      $tool.find("[data-trade-empty]").prop("hidden", ready);
      $tool.find("[data-trade-ready]").prop("hidden", !ready);
      $tool.find("[data-trade-submit]").prop("disabled", !ready);
    };

    $tool.on("change", "input, select", update);
    // trade-in.html?type=laptop opens with that device type picked
    var startType = new URLSearchParams(window.location.search).get("type");
    if (startType) $tool.find("input[name='tradeType'][value='" + startType.replace(/[^\w-]/g, "") + "']").prop("checked", true);
    update();
  });

  /* ----------------------------------------------------------------
   * 19. Skin quiz, gift cards & rewards (beauty demo)
   * Skin quiz: #skinQuiz with one [data-quiz-step] fieldset per question.
   * The answer "skin" and "concern" (radio) and "pref" (checkboxes) match
   * the product data (skin, concern, prefs). The chosen "routine" option
   * lists the steps: data-slots="Cleanse:cleansers,Protect:suncare".
   * The best product for each step is picked from the catalog and shown
   * as a routine with one "add all" button. The result is saved, so the
   * account page can show it as the skin profile.
   * -------------------------------------------------------------- */
  function quizAnswers($form) {
    var pick = function (name) {
      var $input = $form.find("input[name='" + name + "']:checked").first();
      return { value: $input.val() || "", label: $input.attr("data-label") || $input.val() || "" };
    };
    var $routine = $form.find("input[name='routine']:checked");
    return {
      skin: pick("skin"),
      concern: pick("concern"),
      prefs: $form.find("input[name='pref']:checked").map(function () {
        return { value: this.value, label: $(this).attr("data-label") || this.value };
      }).get(),
      slots: String($routine.attr("data-slots") || "Cleanse:cleansers,Treat:serums,Moisturize:moisturizers,Protect:suncare")
        .split(",").map(function (slot) {
          var parts = slot.split(":");
          return { label: parts[0].trim(), category: (parts[1] || "").trim() };
        })
    };
  }

  function scoreProduct(p, answers) {
    var has = function (list, value) { return Array.isArray(list) && list.indexOf(value) !== -1; };
    var score = 0;
    var why = [];
    if (has(p.skin, answers.skin.value)) { score += 3; why.push("Suits " + answers.skin.label.toLowerCase() + " skin"); }
    if (has(p.concern, answers.concern.value)) { score += 4; why.push("Targets " + answers.concern.label.toLowerCase()); }
    answers.prefs.forEach(function (pref) {
      if (has(p.prefs, pref.value)) { score += 1; why.push(pref.label); } else { score -= 2; }
    });
    return { product: p, score: score, why: why };
  }

  function quizRoutine(answers) {
    return answers.slots.map(function (slot) {
      var best = CATALOG.filter(function (p) { return p.category === slot.category && p.inStock; })
        .map(function (p) { return scoreProduct(p, answers); })
        .sort(function (a, b) { return b.score - a.score; })[0];
      return best ? { label: slot.label, product: best.product, why: best.why } : null;
    }).filter(Boolean);
  }

  function routineHtml(picks) {
    var total = 0;
    var steps = picks.map(function (pick, i) {
      var p = pick.product;
      var first = p.colors[0] || { name: "", image: p.image };
      var id = "quiz-" + escapeHtml(p.id);
      total += p.price;
      return '<li class="routine-step" data-bundle-item data-product-id="' + escapeHtml(p.id) + '" data-name="' + escapeHtml(p.name) +
        '" data-price="' + p.price + '" data-image="' + escapeHtml(first.image) + '" data-url="' + escapeHtml(detailUrl(p)) + '" data-variant="' + escapeHtml(first.name) + '">' +
        '<input class="form-check-input routine-check" type="checkbox" id="' + id + '" checked data-bundle-check data-price="' + p.price + '">' +
        '<label class="routine-label" for="' + id + '">' +
          '<span class="routine-num">Step ' + (i + 1) + " &middot; " + escapeHtml(pick.label) + "</span>" +
          '<img src="' + escapeHtml(first.image) + '" alt="" ' + IMG_SIZE + ">" +
          '<span class="routine-name">' + escapeHtml(p.name) + "</span>" +
          '<span class="routine-meta">' + escapeHtml(first.name) + " &middot; " + money(p.price) + "</span>" +
          (pick.why.length ? '<span class="routine-why">' + escapeHtml(pick.why.join(" \u00b7 ")) + "</span>" : "") +
        "</label></li>";
    }).join("");
    return '<div class="routine" data-bundle><ol class="routine-steps" aria-label="Your routine">' + steps + "</ol>" +
      '<div class="routine-total"><p>Your routine: <span data-bundle-count>' + picks.length + "</span> products</p>" +
      "<strong data-bundle-total>" + money(total) + "</strong>" +
      '<button class="btn btn-primary" type="button" data-bundle-add>Add routine to bag</button>' +
      '<small><i class="bi bi-gift" aria-hidden="true"></i> Pick 2 free samples at checkout</small></div></div>';
  }

  var $quiz = $("#skinQuiz");
  if ($quiz.length) {
    var $quizSteps = $quiz.find("[data-quiz-step]");
    var $result = $("[data-quiz-result]");
    var quizStep = 0;

    var showQuizStep = function (n, focus) {
      quizStep = n;
      $quizSteps.each(function (i) { $(this).prop("hidden", i !== n); });
      $quiz.find("[data-quiz-current]").text(n + 1);
      $quiz.find("[data-quiz-total]").text($quizSteps.length);
      $quiz.find("[data-quiz-bar]").css("width", ((n + 1) / $quizSteps.length * 100) + "%");
      $quiz.find("[data-quiz-prev]").prop("hidden", n === 0);
      $quiz.find("[data-quiz-next]").prop("hidden", n === $quizSteps.length - 1);
      $quiz.find("[data-quiz-submit]").prop("hidden", n !== $quizSteps.length - 1);
      if (focus) $quizSteps.eq(n).find("legend").attr("tabindex", "-1").trigger("focus");
    };

    // A step is done when every required radio group in it has an answer
    var quizStepValid = function (n) {
      var $step = $quizSteps.eq(n);
      var valid = true;
      $step.find("input[required]").each(function () {
        if (!$step.find("input[name='" + this.name + "']:checked").length) valid = false;
      });
      $step.find("[data-quiz-error]").prop("hidden", valid);
      if (!valid) $step.find("input").first().trigger("focus");
      return valid;
    };

    var showResult = function (answers, picks) {
      $result.find("[data-quiz-skin]").text(answers.skin.label.toLowerCase());
      var profile = [["Skin type", answers.skin.label], ["Main concern", answers.concern.label]];
      if (answers.prefs.length) profile.push(["Must be", answers.prefs.map(function (x) { return x.label; }).join(", ")]);
      $result.find("[data-quiz-profile]").html(profile.map(function (row) {
        return "<li><span>" + escapeHtml(row[0]) + "</span><strong>" + escapeHtml(row[1]) + "</strong></li>";
      }).join(""));
      var $routine = $result.find("[data-quiz-routine]").html(routineHtml(picks));
      initBundle($routine.children("[data-bundle]"));
      $quiz.prop("hidden", true);
      $("[data-quiz-intro]").prop("hidden", true);
      $result.prop("hidden", false);
    };

    $quiz.on("change", "input", function () {
      $(this).closest("[data-quiz-step]").find("[data-quiz-error]").prop("hidden", true);
    });
    $quiz.on("click", "[data-quiz-next]", function () {
      if (quizStepValid(quizStep)) showQuizStep(quizStep + 1, true);
    });
    $quiz.on("click", "[data-quiz-prev]", function () { showQuizStep(quizStep - 1, true); });

    $quiz.on("submit", function (event) {
      event.preventDefault();
      for (var i = 0; i < $quizSteps.length; i++) {
        if (!quizStepValid(i)) { showQuizStep(i, true); return; }
      }
      var answers = quizAnswers($quiz);
      var picks = quizRoutine(answers);
      writeValue(QUIZ_KEY, {
        skin: answers.skin, concern: answers.concern, prefs: answers.prefs, slots: answers.slots,
        ids: picks.map(function (pick) { return pick.product.id; }), date: new Date().toISOString()
      });
      showResult(answers, picks);
      $result.find("h2").first().attr("tabindex", "-1").trigger("focus");
      window.scrollTo({ top: Math.max(0, $result.offset().top - 120), behavior: "smooth" });
    });

    $(document).on("click", "[data-quiz-restart]", function () {
      $quiz[0].reset();
      $quiz.prop("hidden", false);
      $("[data-quiz-intro]").prop("hidden", false);
      $result.prop("hidden", true);
      showQuizStep(0, true);
    });

    // Coming back: show the last result straight away
    var savedQuiz = readValue(QUIZ_KEY, null);
    showQuizStep(0, false);
    if (savedQuiz && savedQuiz.skin && savedQuiz.slots) {
      showResult(savedQuiz, quizRoutine(savedQuiz));
    }
  }

  // Rewards calculator: [data-points-calc] with a range input [data-points-spend]
  // (spend per month). data-tiers="Name:yearly spend from:points per $1,...".
  // Every data-reward-every points are worth data-reward-value dollars.
  $("[data-points-calc]").each(function () {
    var $calc = $(this);
    var tiers = String($calc.attr("data-tiers") || "Member:0:1").split(",").map(function (tier) {
      var parts = tier.split(":");
      return { name: parts[0].trim(), min: parseFloat(parts[1]) || 0, rate: parseFloat(parts[2]) || 1 };
    });
    var every = parseFloat($calc.attr("data-reward-every")) || 500;
    var value = parseFloat($calc.attr("data-reward-value")) || 10;
    var update = function () {
      var month = parseFloat($calc.find("[data-points-spend]").val()) || 0;
      var year = month * 12;
      var tier = tiers.filter(function (t) { return year >= t.min; }).pop() || tiers[0];
      var points = Math.round(year * tier.rate);
      $calc.find("[data-points-spend-out]").text(money(month));
      $calc.find("[data-points-year]").text(points.toLocaleString("en-US"));
      $calc.find("[data-points-reward]").text(money(Math.floor(points / every) * value));
      $calc.find("[data-points-tier]").text(tier.name);
    };
    $calc.on("input change", "[data-points-spend]", update);
    update();
  });

  // Account page: the saved quiz result as a skin profile
  var $profile = $("[data-skin-profile]");
  if ($profile.length) {
    var quiz = readValue(QUIZ_KEY, null);
    if (quiz && quiz.skin) {
      $profile.find("[data-profile-skin]").text(quiz.skin.label);
      $profile.find("[data-profile-concern]").text(quiz.concern.label);
      $profile.find("[data-profile-prefs]").text(quiz.prefs && quiz.prefs.length ? quiz.prefs.map(function (x) { return x.label; }).join(", ") : "No preference");
      var routine = (quiz.ids || []).map(findProduct).filter(Boolean);
      $profile.find("[data-profile-products]").html(routine.map(function (p) {
        return '<li><img src="' + escapeHtml(p.image) + '" alt="" ' + IMG_SIZE + '><a href="' + escapeHtml(detailUrl(p)) + '">' + escapeHtml(p.name) + "</a><span>" + money(p.price) + "</span></li>";
      }).join(""));
      $profile.find("[data-profile-filled]").prop("hidden", false);
      $profile.find("[data-profile-empty]").prop("hidden", true);
    }
  }

  // Gift card: <form data-gift-card data-name="eGift card" data-image="..."> with
  // amount radios (name="amount") and a recipient name (name="recipientName").
  // Do not add the "needs-validation" class: this handler checks the form itself.
  // The other fields (email, message, date) go to your shop system with the order.
  $("[data-gift-card]").each(function () {
    var $form = $(this);
    var amount = function () { return parseFloat($form.find("input[name='amount']:checked").val()) || 0; };
    // [data-gift-amount] anywhere in the same section shows the chosen amount (card preview, button)
    var update = function () { $form.closest("section").add($form).find("[data-gift-amount]").text(money(amount())); };
    $form.on("change", "input[name='amount']", update);
    update();
    $form.on("submit", function (event) {
      event.preventDefault();
      $form.addClass("was-validated");
      if (!this.checkValidity()) {
        $form.find(":invalid").first().trigger("focus");
        return;
      }
      var to = String($form.find("[name='recipientName']").val() || "").trim();
      $form.attr({
        "data-product-id": "gift-card-" + amount(),
        "data-price": amount(),
        "data-variant": money(amount()) + (to ? " for " + to : "")
      });
      addFrom($form, 1);
      openMiniCart();
      $form.find("input[type='text'], input[type='email'], input[type='date'], textarea").val("");
      $form.removeClass("was-validated");
    });
  });

  /* ----------------------------------------------------------------
   * 20. Track order & account
   * -------------------------------------------------------------- */
  var $track = $("#trackForm");
  if ($track.length) {
    var showTracking = function (number, email) {
      var order = readValue(ORDER_KEY, null);
      var $result = $("[data-track-result]");
      var mine = order && order.number && order.number.toUpperCase() === number.replace(/^#/, "").toUpperCase();
      $result.find("[data-track-number]").text("#" + number.replace(/^#/, "").toUpperCase());
      $result.find("[data-track-email]").text(email || (mine ? order.email : ""));
      var arrival = new Date(Date.now() + 12 * 86400000).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
      $result.find("[data-track-date]").text(arrival);
      $result.find("[data-track-items]").html(mine ? order.items.map(summaryItemHtml).join("") : "")
        .closest("[data-track-items-box]").prop("hidden", !mine);
      $result.prop("hidden", false);
      $("[data-track-tips]").prop("hidden", true);
      $result.find("h2").first().attr("tabindex", "-1").trigger("focus");
    };

    $track.on("submit", function (event) {
      event.preventDefault();
      $track.addClass("was-validated");
      if (!this.checkValidity()) {
        $track.find(":invalid").first().trigger("focus");
        return;
      }
      showTracking(String($track.find("[name='order']").val() || "").trim(), String($track.find("[name='email']").val() || "").trim());
    });

    // track-order.html?order=VT-123456 opens the result straight away
    var orderParam = new URLSearchParams(window.location.search).get("order");
    if (orderParam) {
      var clean = orderParam.replace(/[^\w-]/g, "");
      $track.find("[name='order']").val(clean);
      showTracking(clean, "");
    }
  }

  // Account page: the last order placed in this browser appears first
  var $accountOrders = $("[data-account-orders]");
  if ($accountOrders.length) {
    var last = readValue(ORDER_KEY, null);
    if (last && last.number && last.totals) {
      var count = last.items.reduce(function (sum, item) { return sum + item.qty; }, 0);
      var date = new Date(last.date || Date.now()).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
      $accountOrders.prepend('<tr><th scope="row">#' + escapeHtml(last.number) + "</th><td>" + date + "</td>" +
        '<td><span class="status-badge is-progress">Processing</span></td>' +
        "<td>" + money(last.totals.total) + ' <span class="text-muted-sm">for ' + count + (count === 1 ? " item" : " items") + "</span></td>" +
        '<td><a class="link-arrow" href="track-order.html?order=' + encodeURIComponent(last.number) + '">Track</a></td></tr>');
    }
    $("[data-account-order-count]").text($accountOrders.children("tr").length);
  }

  /* ----------------------------------------------------------------
   * 21. Start
   * -------------------------------------------------------------- */
  renderCart();
  if ($cartPage.length || $checkout.length) renderCartViews();
  if ($wishlistPage.length) renderWishlistPage();
  if ($comparePage.length) renderComparePage();
  renderLists();

  // Keep several open tabs in sync
  $(window).on("storage", function (event) {
    var key = event.originalEvent ? event.originalEvent.key : event.key;
    if (key === KEYS.cart) { cart = refreshCartImages(read(KEYS.cart)); renderCart(); }
    if (key === KEYS.wishlist || key === KEYS.compare) {
      lists = { wishlist: read(KEYS.wishlist), compare: read(KEYS.compare) };
      renderLists();
      $(document).trigger("vantara:lists", [key === KEYS.wishlist ? "wishlist" : "compare"]);
    }
  });

  // Public helpers for other pages (cart, checkout, wishlist in later parts)
  window.VantaraShop = {
    money: money,
    getCart: function () { return cart.slice(); },
    setCart: function (items) { cart = items; saveCart(); },
    totals: computeTotals,
    getOrder: function () { return readValue(ORDER_KEY, null); },
    getList: function (name) { return (lists[name] || []).slice(); },
    toggleList: toggleList,
    notify: notify
  };
})(jQuery);
