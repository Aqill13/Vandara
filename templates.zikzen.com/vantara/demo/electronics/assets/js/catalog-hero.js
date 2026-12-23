(function () {
  "use strict";
  const hero = document.querySelector(".hero");
  const products = window.VANTARA_PRODUCTS || [];
  if (!hero || !products.length) return;
  const escape = value => String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);
  const link = p => "product.html?product=" + encodeURIComponent(p.id);
  const featured = ["phones", "audio", "computers"].map(category => products.find(p => p.category === category)).filter(Boolean);
  const slides = featured.map((p, i) =>
    '<div class="swiper-slide"><div class="hero-slide ' + ["slide-violet", "slide-ink", "slide-teal"][i] + '">' +
    '<div class="hero-copy"><span class="hero-kicker">' + escape(p.brand) + '</span>' +
    '<h2 class="hero-title">' + escape(p.name) + '</h2><p class="hero-text">' + escape(p.blurb) + '</p>' +
    '<p class="hero-price"><strong>$' + p.price.toLocaleString("en-US") + '</strong> · Illustrative demo price</p>' +
    '<div class="hero-actions"><a class="btn btn-accent" href="' + link(p) + '">View product</a>' +
    '<a class="btn btn-outline-light" href="shop.html?category=' + p.category + '">Shop now</a></div></div>' +
    '<div class="hero-art"><img src="' + escape(p.image) + '" alt="" width="900" height="700"></div></div></div>'
  ).join("");
  const promos = ["wearables", "accessories"].map(category => products.find(p => p.category === category)).filter(Boolean).map(p =>
    '<a class="side-promo side-promo-light" href="' + link(p) + '"><span class="side-promo-copy">' +
    '<span class="eyebrow">' + escape(p.categoryName) + '</span><strong>' + escape(p.name) + '</strong>' +
    '<span class="side-promo-price">$' + p.price.toLocaleString("en-US") + '</span></span>' +
    '<img src="' + escape(p.image) + '" alt="" width="480" height="480"></a>'
  ).join("");
  hero.innerHTML = '<div class="container"><div class="row g-3 g-lg-4"><div class="col-xl-8">' +
    '<div class="hero-slider" data-carousel-wrap><div class="swiper" data-carousel data-per-view="1,1,1,1" data-gap="0" data-effect="fade" data-autoplay="6500">' +
    '<div class="swiper-wrapper">' + slides + '</div></div><div class="hero-dots" data-carousel-dots></div></div></div>' +
    '<div class="col-xl-4"><div class="hero-side">' + promos + '</div></div></div></div>';
})();
