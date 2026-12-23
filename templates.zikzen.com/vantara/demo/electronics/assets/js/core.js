/**
 * Template Name: Vantara - Multipurpose HTML Template
 * File: core.js - shared by every demo
 * Version: 1.0.0
 * Author: ZikZen Solutions
 * Requires: jQuery 4, Bootstrap 5.3 (bundle), Swiper 14, GLightbox 3
 * ------------------------------------------------------------------
 * TABLE OF CONTENTS
 *  01. Preloader
 *  02. Sticky header & back to top progress
 *  03. Mobile menu submenus
 *  04. Scroll reveal
 *  05. Counters
 *  06. Progress bars
 *  07. Sliders (Swiper)
 *  08. Lightbox (GLightbox)
 *  09. Portfolio filter
 *  10. Pricing switch
 *  11. Forms (validation + demo message)
 *  12. Back to top click
 *  13. Footer year
 *  14. FAQ page navigation (Bootstrap ScrollSpy)
 *  15. Carousels (any demo)
 *  16. FAQ search
 *  17. Show / hide password
 *  18. Open a tab from the address (page.html#tab-id)
 *  19. Countdown timers
 *  20. Copy buttons
 *  21. Buttons that fill in a form field
 *  22. Fields filled from the address (page.html?booking=VR-123)
 * ------------------------------------------------------------------
 */
(function ($) {
  "use strict";

  var $window = $(window);
  var $html = $("html");
  var hasObserver = "IntersectionObserver" in window;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Enables reveal styles only when JavaScript runs
  if (hasObserver && !reduceMotion) {
    $html.addClass("js-reveal");
  }

  // Runs a callback once, when an element scrolls into view
  function onVisible(elements, callback, threshold) {
    if (!elements.length) return;
    if (!hasObserver) {
      $(elements).each(function () { callback(this); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          callback(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: threshold || 0.2, rootMargin: "0px 0px -40px 0px" });
    $(elements).each(function () { observer.observe(this); });
  }

  /* ----------------------------------------------------------------
   * 01. Preloader
   * -------------------------------------------------------------- */
  function hidePreloader() {
    $(".preloader").addClass("is-hidden");
  }
  $window.on("load", hidePreloader);
  setTimeout(hidePreloader, 2500); // safety net for slow third-party files

  /* ----------------------------------------------------------------
   * 02. Sticky header & back to top progress
   * -------------------------------------------------------------- */
  var $header = $("#siteHeader");
  var $backToTop = $(".back-to-top");
  var $ring = $backToTop.find(".progress-ring circle");
  var ringLength = $ring.length ? 2 * Math.PI * parseFloat($ring.attr("r")) : 0;
  var ticking = false;

  if ($ring.length) {
    $ring.css({ strokeDasharray: ringLength, strokeDashoffset: ringLength });
  }

  function onScroll() {
    var scrollTop = $window.scrollTop();
    var maxScroll = $(document).height() - $window.height();

    $header.toggleClass("is-sticky", scrollTop > 40);
    $backToTop.toggleClass("is-visible", scrollTop > 500);

    if ($ring.length && maxScroll > 0) {
      $ring.css("strokeDashoffset", ringLength - (scrollTop / maxScroll) * ringLength);
    }
    ticking = false;
  }

  $window.on("scroll", function () {
    if (!ticking) {
      window.requestAnimationFrame(onScroll);
      ticking = true;
    }
  });
  onScroll();

  /* ----------------------------------------------------------------
   * 03. Mobile menu submenus
   * -------------------------------------------------------------- */
  $(".mobile-nav .sub-toggle").on("click", function () {
    var $button = $(this);
    var isOpen = $button.attr("aria-expanded") === "true";
    $button.attr("aria-expanded", String(!isOpen));
    $button.siblings(".sub").stop(true, true).slideToggle(250, function () {
      $button.parent().toggleClass("is-open", !isOpen);
      $(this).css("display", "");
    });
  });

  /* ----------------------------------------------------------------
   * 04. Scroll reveal
   * Use data-reveal (up), data-reveal="left|right|zoom" and
   * data-reveal-delay="100" (milliseconds) on any element.
   * -------------------------------------------------------------- */
  $("[data-reveal-delay]").each(function () {
    $(this).css("transitionDelay", parseInt($(this).attr("data-reveal-delay"), 10) + "ms");
  });
  onVisible($("[data-reveal]"), function (element) {
    $(element).addClass("is-revealed");
  }, 0.15);

  /* ----------------------------------------------------------------
   * 05. Counters
   * <span class="counter" data-count="850">850</span>
   * -------------------------------------------------------------- */
  function formatNumber(value, decimals) {
    return value.toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function runCounter(element) {
    var $counter = $(element);
    var target = parseFloat($counter.attr("data-count"));
    var decimals = ($counter.attr("data-count").split(".")[1] || "").length;
    var duration = 1800;
    var start = null;

    if (reduceMotion || isNaN(target)) {
      $counter.text(formatNumber(target, decimals));
      return;
    }

    function step(timestamp) {
      if (!start) start = timestamp;
      var progress = Math.min((timestamp - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      $counter.text(formatNumber(target * eased, decimals));
      if (progress < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }

  var $counters = $(".counter");
  if (hasObserver && !reduceMotion) {
    $counters.text("0");
  }
  onVisible($counters, runCounter, 0.5);

  /* ----------------------------------------------------------------
   * 06. Progress bars
   * <div class="progress-fill" data-value="85"></div>
   * -------------------------------------------------------------- */
  onVisible($(".progress-fill"), function (element) {
    $(element).css("width", parseFloat($(element).attr("data-value")) + "%");
  }, 0.4);

  /* ----------------------------------------------------------------
   * 07. Sliders (Swiper)
   * -------------------------------------------------------------- */
  if (typeof window.Swiper === "function") {
    $(".testimonial-slider").each(function () {
      var $slider = $(this);
      var $section = $slider.closest("section");
      new window.Swiper(this, {
        slidesPerView: 1,
        spaceBetween: 24,
        loop: true,
        speed: 700,
        autoplay: { delay: 5500, disableOnInteraction: false, pauseOnMouseEnter: true },
        pagination: { el: $section.find(".slider-pagination")[0], clickable: true },
        navigation: {
          nextEl: $section.find(".slider-next")[0],
          prevEl: $section.find(".slider-prev")[0],
          addIcons: false
        },
        breakpoints: {
          768: { slidesPerView: 2 },
          1200: { slidesPerView: 3, spaceBetween: 30 }
        }
      });
    });
  }

  /* ----------------------------------------------------------------
   * 08. Lightbox (GLightbox)
   * -------------------------------------------------------------- */
  if (typeof window.GLightbox === "function") {
    window.GLightbox({ selector: ".glightbox", touchNavigation: true, loop: true });
  }

  /* ----------------------------------------------------------------
   * 09. Portfolio filter
   * Buttons: [data-filter="*"] or [data-filter="finance"]
   * Items:   [data-category="finance strategy"]
   * -------------------------------------------------------------- */
  $(".filter-buttons").on("click", "[data-filter]", function () {
    var $button = $(this);
    var filter = $button.attr("data-filter");
    var $items = $($button.closest(".filter-buttons").attr("data-target")).children("[data-category]");

    $button.addClass("active").attr("aria-pressed", "true")
      .siblings().removeClass("active").attr("aria-pressed", "false");

    $items.each(function () {
      var $item = $(this);
      var categories = ($item.attr("data-category") || "").split(" ");
      var show = filter === "*" || categories.indexOf(filter) !== -1;
      if (show) {
        $item.stop(true, true).fadeIn(300);
      } else {
        $item.stop(true, true).fadeOut(200);
      }
    });
  });

  /* ----------------------------------------------------------------
   * 10. Pricing switch (monthly / yearly)
   * <input class="pricing-switch" type="checkbox">
   * <span class="price-amount" data-monthly="49" data-yearly="39">49</span>
   * -------------------------------------------------------------- */
  $(".pricing-switch").on("change", function () {
    var yearly = $(this).is(":checked");
    $(".price-amount").each(function () {
      var $price = $(this);
      $price.text(yearly ? $price.attr("data-yearly") : $price.attr("data-monthly"));
    });
    $(".price-period").text(yearly ? "/month, billed yearly" : "/month");
    $(".pricing-labels [data-period]").each(function () {
      $(this).toggleClass("active", $(this).attr("data-period") === (yearly ? "yearly" : "monthly"));
    });
  });

  /* ----------------------------------------------------------------
   * 11. Forms (validation + demo message)
   * All forms with class "needs-validation" are checked in the browser.
   * - action="#"  : demo mode, shows the data-success message
   * - action="url": a valid form is sent to that URL (your mail script)
   * -------------------------------------------------------------- */
  $(".needs-validation").on("submit", function (event) {
    var form = this;
    var $form = $(form);
    var action = ($form.attr("action") || "").trim();
    var isDemo = action === "" || action === "#";
    var $note = $form.find(".form-note");
    if (!$note.length) {
      $note = $form.nextAll(".form-note").first();
    }

    if (!form.checkValidity()) {
      event.preventDefault();
      $form.addClass("was-validated");
      $note.removeClass("is-success").text("");
      $form.find(":invalid").first().trigger("focus");
      return;
    }

    if (!isDemo) {
      return; // valid: let the browser send the form to your script
    }

    event.preventDefault();
    $form.removeClass("was-validated");
    $note.addClass("is-success").text($form.attr("data-success") || "Thank you! Your message has been sent.");
    form.reset();
    // Demo only: data-redirect="account.html" opens a page after the message
    if ($form.attr("data-redirect")) {
      setTimeout(function () { window.location.href = $form.attr("data-redirect"); }, 1200);
    }
  });

  /* ----------------------------------------------------------------
   * 12. Back to top click
   * -------------------------------------------------------------- */
  $backToTop.on("click", function () {
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  });

  /* ----------------------------------------------------------------
   * 13. Footer year
   * -------------------------------------------------------------- */
  $("[data-year]").text(new Date().getFullYear());

  /* ----------------------------------------------------------------
   * 14. FAQ page navigation (Bootstrap ScrollSpy)
   * Highlights the sidebar link of the FAQ group in view.
   * -------------------------------------------------------------- */
  var $faqNav = $("#faqNav");
  if ($faqNav.length && window.bootstrap && window.bootstrap.ScrollSpy) {
    new window.bootstrap.ScrollSpy(document.body, {
      target: "#faqNav",
      rootMargin: "0px 0px -55%"
    });

    // Above the first topic nothing is in view: keep the first link active
    var keepFirstActive = function () {
      if (!$faqNav.find(".active").length) {
        $faqNav.find(".nav-link").first().addClass("active");
      }
    };
    var faqTimer;
    $window.on("scroll", function () {
      clearTimeout(faqTimer);
      faqTimer = setTimeout(keepFirstActive, 150);
    });
    setTimeout(keepFirstActive, 150);
  }
  /* ----------------------------------------------------------------
   * 15. Carousels (any demo)
   * <div class="swiper" data-carousel data-per-view="1,2,3,4" data-gap="24">
   * Per view = slides on phones, tablets (768px), laptops (992px), desktops (1200px).
   * Arrows/dots: [data-carousel-prev], [data-carousel-next], [data-carousel-dots]
   * inside the closest [data-carousel-wrap] (or the section).
   * Options: data-autoplay="6000" (ms per slide), data-effect="fade" (one slide at a time).
   * -------------------------------------------------------------- */
  if (typeof window.Swiper === "function") {
    $("[data-carousel]").each(function () {
      var $slider = $(this);
      var $wrap = $slider.closest("[data-carousel-wrap]");
      if (!$wrap.length) $wrap = $slider.closest("section");
      var view = ($slider.attr("data-per-view") || "1,2,3,4").split(",").map(Number);
      var gap = parseInt($slider.attr("data-gap") || "24", 10);
      var options = {
        slidesPerView: view[0],
        spaceBetween: Math.min(gap, 16),
        speed: 600,
        watchOverflow: true,
        breakpoints: {
          768: { slidesPerView: view[1] || view[0], spaceBetween: gap },
          992: { slidesPerView: view[2] || view[1] || view[0], spaceBetween: gap },
          1200: { slidesPerView: view[3] || view[2] || view[1] || view[0], spaceBetween: gap }
        }
      };
      var $prev = $wrap.find("[data-carousel-prev]");
      var $next = $wrap.find("[data-carousel-next]");
      var $dots = $wrap.find("[data-carousel-dots]");
      if ($prev.length && $next.length) {
        options.navigation = { prevEl: $prev[0], nextEl: $next[0], addIcons: false };
      }
      if ($dots.length) {
        options.pagination = { el: $dots[0], clickable: true };
      }
      if ($slider.attr("data-effect") === "fade") {
        options.effect = "fade";
        options.fadeEffect = { crossFade: true };
        options.speed = 1200;
      }
      if ($slider.is("[data-autoplay]")) {
        options.autoplay = { delay: parseInt($slider.attr("data-autoplay") || "5000", 10), disableOnInteraction: false, pauseOnMouseEnter: true };
        options.loop = true;
      }
      new window.Swiper(this, options);
    });
  }

  /* ----------------------------------------------------------------
   * 16. FAQ search
   * <input data-faq-search data-target="#faqGroups">
   * Hides .accordion-item rows that do not match, and [data-faq-group]
   * blocks with no matches. Shows [data-faq-empty] when nothing matches.
   * data-item=".glossary-item" searches other rows (a glossary, a list).
   * -------------------------------------------------------------- */
  $("[data-faq-search]").each(function () {
    var $input = $(this);
    var $scope = $($input.attr("data-target"));
    var item = $input.attr("data-item") || ".accordion-item";
    var $empty = $("[data-faq-empty]");
    var run = function () {
      var words = String($input.val() || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
      var total = 0;
      $scope.find(item).each(function () {
        var text = $(this).text().toLowerCase();
        var match = words.every(function (word) { return text.indexOf(word) !== -1; });
        $(this).toggleClass("d-none", !match);
        if (match) total++;
      });
      $scope.find("[data-faq-group]").each(function () {
        $(this).toggleClass("d-none", !$(this).find(item).not(".d-none").length);
      });
      $empty.prop("hidden", total > 0);
      $("[data-faq-count]").text(total);
    };
    $input.on("input", run);
    $input.closest("form").on("submit", function (event) {
      event.preventDefault();
      run();
    });
  });

  /* ----------------------------------------------------------------
   * 17. Show / hide password
   * <button type="button" data-password-toggle="#passwordId">
   * -------------------------------------------------------------- */
  $(document).on("click", "[data-password-toggle]", function () {
    var $button = $(this);
    var $input = $($button.attr("data-password-toggle"));
    var show = $input.attr("type") === "password";
    $input.attr("type", show ? "text" : "password");
    $button.attr({ "aria-pressed": String(show), "aria-label": show ? "Hide password" : "Show password" });
    $button.find(".bi").toggleClass("bi-eye", !show).toggleClass("bi-eye-slash", show);
  });

  /* ----------------------------------------------------------------
   * 18. Open a tab from the address (page.html#tab-id)
   * Works with Bootstrap tabs and pills: [data-bs-toggle="tab|pill"]
   * -------------------------------------------------------------- */
  function openTabFromHash() {
    var hash = window.location.hash;
    if (!hash || !/^#[\w-]+$/.test(hash) || !window.bootstrap || !window.bootstrap.Tab) return;
    var trigger = document.querySelector("[data-bs-toggle='tab'][data-bs-target='" + hash + "'], [data-bs-toggle='pill'][data-bs-target='" + hash + "']");
    if (trigger) window.bootstrap.Tab.getOrCreateInstance(trigger).show();
  }
  openTabFromHash();
  $window.on("hashchange", openTabFromHash);

  /* ----------------------------------------------------------------
   * 19. Countdown timers
   * data-countdown="2026-12-31T23:59:59" or data-countdown-days="3"
   * (ends at midnight, the given number of days from today).
   * Inside: [data-days], [data-hours], [data-minutes], [data-seconds]
   * -------------------------------------------------------------- */
  $("[data-countdown], [data-countdown-days]").each(function () {
    var $timer = $(this);
    var end;
    if ($timer.attr("data-countdown")) {
      end = Date.parse($timer.attr("data-countdown"));
    } else {
      var date = new Date();
      date.setHours(23, 59, 59, 0);
      end = date.getTime() + (Math.max(1, parseInt($timer.attr("data-countdown-days"), 10) || 1) - 1) * 86400000;
    }
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    var interval;
    function tick() {
      var left = Math.max(0, end - Date.now());
      var seconds = Math.floor(left / 1000);
      $timer.find("[data-days]").text(pad(Math.floor(seconds / 86400)));
      $timer.find("[data-hours]").text(pad(Math.floor(seconds % 86400 / 3600)));
      $timer.find("[data-minutes]").text(pad(Math.floor(seconds % 3600 / 60)));
      $timer.find("[data-seconds]").text(pad(seconds % 60));
      if (left === 0) clearInterval(interval);
    }
    tick();
    interval = setInterval(tick, 1000);
  });

  /* ----------------------------------------------------------------
   * 20. Copy buttons
   * <button type="button" data-copy="VANTARA10">Copy</button>
   * The button text changes to "Copied" for two seconds.
   * -------------------------------------------------------------- */
  $(document).on("click", "[data-copy]", function () {
    var $btn = $(this);
    var text = $btn.attr("data-copy");
    var done = function () {
      if (!$btn.data("label")) $btn.data("label", $btn.html());
      $btn.addClass("is-copied").text($btn.attr("data-copied") || "Copied");
      clearTimeout($btn.data("timer"));
      $btn.data("timer", setTimeout(function () {
        $btn.removeClass("is-copied").html($btn.data("label"));
      }, 2000));
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, done);
    } else {
      var $tmp = $("<textarea readonly>").val(text).css({ position: "fixed", opacity: 0 }).appendTo("body");
      $tmp[0].select();
      try { document.execCommand("copy"); } catch (e) { /* not supported */ }
      $tmp.remove();
      done();
    }
  });

  /* ----------------------------------------------------------------
   * 21. Buttons that fill in a form field
   * <a href="#spaBooking" data-fill="#spaTreatment" data-fill-value="Island massage">
   * Sets the field, scrolls to the link target and focuses the field.
   * -------------------------------------------------------------- */
  $(document).on("click", "[data-fill]", function (e) {
    var $field = $($(this).attr("data-fill"));
    if (!$field.length) return;
    $field.val($(this).attr("data-fill-value")).trigger("change");
    var target = $(this).attr("href");
    if (target && target.charAt(0) === "#" && $(target).length) {
      e.preventDefault();
      var rootStyle = getComputedStyle(document.documentElement);
      // --sticky-top (two-row headers) or --header-height
      var offset = parseInt(rootStyle.getPropertyValue("--sticky-top"), 10) || parseInt(rootStyle.getPropertyValue("--header-height"), 10) || 80;
      var top = $(target).offset().top - offset - 24;
      window.scrollTo({ top: top, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
    setTimeout(function () { $field.trigger("focus"); }, 400);
  });

  /* ----------------------------------------------------------------
   * 22. Fields filled from the address
   * <input name="booking" data-from-url="booking"> takes the value of
   * ?booking=... from the page address. Works for selects too.
   * -------------------------------------------------------------- */
  var pageParams = new URLSearchParams(window.location.search);
  $("[data-from-url]").each(function () {
    var value = pageParams.get($(this).attr("data-from-url"));
    if (!value) return;
    if ($(this).is("select") && !$(this).find("option").filter(function () { return this.value === value || $(this).text() === value; }).length) return;
    $(this).val(value.slice(0, 200));
  });

})(jQuery);
