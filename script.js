document.addEventListener("DOMContentLoaded", function () {
  var root = document.documentElement;
  var header = document.querySelector(".site-header");
  var menuToggle = document.getElementById("menuToggle");
  var mobileNav = document.getElementById("mobileNav");
  var modal = document.getElementById("videoModal");
  var modalClose = document.getElementById("modalClose");
  var frame = document.getElementById("videoFrame");
  var year = document.getElementById("year");

  var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  function prefersReducedMotion() {
    return motionQuery.matches;
  }

  if (year) {
    year.textContent = new Date().getFullYear();
  }

  /* ---------------------------------------------------------------
     Header state on scroll
  ---------------------------------------------------------------- */
  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 12);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------------------------------------------------------------
     Mobile navigation
  ---------------------------------------------------------------- */
  if (menuToggle && mobileNav) {
    var closeMenu = function () {
      menuToggle.setAttribute("aria-expanded", "false");
      mobileNav.hidden = true;
    };

    menuToggle.addEventListener("click", function () {
      var isOpen = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!isOpen));
      mobileNav.hidden = isOpen;
    });

    mobileNav.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeMenu();
    });

    window.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !mobileNav.hidden) {
        closeMenu();
        menuToggle.focus();
      }
    });
  }

  /* ---------------------------------------------------------------
     Back to top — always the absolute top of the page
  ---------------------------------------------------------------- */
  var topTriggers = document.querySelectorAll("[data-to-top]");

  function scrollToTop() {
    // A hash in the URL (for example #top after an earlier click) stops the
    // browser from scrolling again, so clear it before moving.
    if (window.location.hash) {
      history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search
      );
    }

    try {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: prefersReducedMotion() ? "auto" : "smooth"
      });
    } catch (error) {
      window.scrollTo(0, 0);
    }

    window.setTimeout(updateActiveNav, 60);
  }

  Array.prototype.forEach.call(topTriggers, function (trigger) {
    trigger.addEventListener("click", function (event) {
      event.preventDefault();
      scrollToTop();
    });
  });

  /* ---------------------------------------------------------------
     Active navigation — follows the scroll in both directions
  ---------------------------------------------------------------- */
  var navLinks = Array.prototype.slice.call(
    document.querySelectorAll('.nav a[href^="#"], .mobile-nav a[href^="#"]')
  );
  var sections = ["work", "editing", "about", "youtube", "contact"]
    .map(function (id) {
      return document.getElementById(id);
    })
    .filter(function (section) {
      return Boolean(section);
    });

  function activeLine() {
    var pad = parseFloat(window.getComputedStyle(root).scrollPaddingTop) || 0;
    var headerHeight = header ? header.offsetHeight : 0;
    return Math.max(headerHeight + 12, pad + 6);
  }

  function syncNav(id) {
    navLinks.forEach(function (link) {
      if (id && link.getAttribute("href") === "#" + id) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function updateActiveNav() {
    if (!sections.length) return;

    var line = activeLine();
    var active = null;

    for (var i = 0; i < sections.length; i += 1) {
      var rect = sections[i].getBoundingClientRect();
      if (rect.top <= line && rect.bottom > line) {
        active = sections[i].id;
        break;
      }
    }

    // At the very bottom the last section is the one being read, even when a
    // previous section still crosses the measuring line.
    if (window.innerHeight + window.scrollY >= root.scrollHeight - 2) {
      active = sections[sections.length - 1].id;
    }

    syncNav(active);
  }

  var spy = null;
  var resizeTimer = null;

  function startSpy() {
    if (!sections.length) return;

    if (!("IntersectionObserver" in window)) {
      window.addEventListener("scroll", updateActiveNav, { passive: true });
      updateActiveNav();
      return;
    }

    if (spy) spy.disconnect();

    spy = new IntersectionObserver(
      function () {
        updateActiveNav();
      },
      {
        rootMargin: "-" + Math.round(activeLine()) + "px 0px 0px 0px",
        threshold: 0
      }
    );

    sections.forEach(function (section) {
      spy.observe(section);
    });

    updateActiveNav();
  }

  startSpy();

  // Scroll drives the highlight directly so it never waits on a deferred
  // observer callback; the observer still covers reflow without scrolling.
  window.addEventListener("scroll", updateActiveNav, { passive: true });

  navLinks.forEach(function (link) {
    link.addEventListener("click", function () {
      var id = (link.getAttribute("href") || "").slice(1);
      if (id) syncNav(id);
    });
  });

  window.addEventListener("hashchange", function () {
    window.setTimeout(updateActiveNav, 60);
  });

  window.addEventListener("popstate", function () {
    window.setTimeout(updateActiveNav, 60);
  });

  window.addEventListener("load", updateActiveNav);

  window.addEventListener("resize", function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(startSpy, 150);
  });

  /* ---------------------------------------------------------------
     Video modal
  ---------------------------------------------------------------- */
  var lastFocused = null;

  function openVideo(url) {
    if (!modal || !frame) return;
    lastFocused = document.activeElement;
    frame.src = url + "?autoplay=1&rel=0";
    modal.hidden = false;
    document.body.classList.add("modal-open");
    if (modalClose) modalClose.focus();
  }

  function closeVideo() {
    if (!modal || !frame) return;
    frame.src = "";
    modal.hidden = true;
    document.body.classList.remove("modal-open");
    if (lastFocused && typeof lastFocused.focus === "function") {
      lastFocused.focus();
    }
  }

  document.querySelectorAll("[data-video]").forEach(function (trigger) {
    trigger.addEventListener("click", function () {
      openVideo(trigger.getAttribute("data-video"));
    });
  });

  if (modalClose) modalClose.addEventListener("click", closeVideo);

  if (modal) {
    modal.addEventListener("click", function (event) {
      if (event.target === modal) closeVideo();
    });
  }

  /* ---------------------------------------------------------------
     Timeline lightbox — inspect the Rise of Narsimha edit at size
  ---------------------------------------------------------------- */
  var shotModal = document.getElementById("shotModal");
  var shotTrigger = document.querySelector("[data-shot]");
  var shotClose = document.getElementById("shotClose");
  var shotZoom = document.getElementById("shotZoom");
  var shotScroll = shotModal ? shotModal.querySelector(".lightbox-scroll") : null;

  function openShot() {
    if (!shotModal) return;
    lastFocused = document.activeElement;
    shotModal.setAttribute("data-zoom", "fit");
    if (shotZoom) shotZoom.textContent = "Actual size";
    if (shotScroll) {
      shotScroll.scrollTop = 0;
      shotScroll.scrollLeft = 0;
    }
    shotModal.hidden = false;
    document.body.classList.add("modal-open");
    if (shotClose) shotClose.focus();
  }

  function closeShot() {
    if (!shotModal || shotModal.hidden) return;
    shotModal.hidden = true;
    shotModal.setAttribute("data-zoom", "fit");
    document.body.classList.remove("modal-open");
    if (lastFocused && typeof lastFocused.focus === "function") {
      lastFocused.focus();
    }
  }

  if (shotTrigger) shotTrigger.addEventListener("click", openShot);
  if (shotClose) shotClose.addEventListener("click", closeShot);

  if (shotModal) {
    shotModal.addEventListener("click", function (event) {
      if (event.target === shotModal) closeShot();
    });
  }

  if (shotZoom) {
    shotZoom.addEventListener("click", function () {
      var isActual = shotModal.getAttribute("data-zoom") === "actual";
      shotModal.setAttribute("data-zoom", isActual ? "fit" : "actual");
      shotZoom.textContent = isActual ? "Actual size" : "Fit to screen";
      if (!isActual && shotScroll) {
        shotScroll.scrollTop = 0;
        shotScroll.scrollLeft = 0;
      }
    });
  }

  document.addEventListener("keydown", function (event) {
    var openDialog =
      modal && !modal.hidden
        ? modal
        : shotModal && !shotModal.hidden
          ? shotModal
          : null;

    if (event.key === "Escape") {
      if (modal && !modal.hidden) closeVideo();
      if (shotModal && !shotModal.hidden) closeShot();
    }

    if (event.key === "Tab" && openDialog) {
      var focusables = openDialog.querySelectorAll("button");
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  /* ---------------------------------------------------------------
     Custom cursor — the original two-part design
     The dot tracks the pointer exactly; the ring eases behind it at
     0.15 per frame. Both blend with the page via CSS difference.
  ---------------------------------------------------------------- */
  (function setupCursor() {
    var dot = document.querySelector(".cursor");
    var ring = document.querySelector(".cursor-ring");
    if (!dot || !ring) return;

    var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    var mouse = { x: 0, y: 0 };
    var ringPos = { x: 0, y: 0 };
    var running = false;
    var seen = false;
    var state = "";

    var HEADING_SELECTOR =
      'h1, h2, h3, h4, h5, h6, .brand, [data-cursor="heading"]';
    var TEXT_SELECTOR =
      'a, button, p, li, span, label, summary, img, figure, blockquote, dd, dt, figcaption, input, textarea, select, .reel, .reel-media, .reel-caption, .kicker, .eyebrow, .tool, .reel-title, [data-cursor="text"]';

    function allowed() {
      return finePointer.matches && !prefersReducedMotion();
    }

    function place(el, x, y) {
      el.style.transform =
        "translate3d(" + x + "px, " + y + "px, 0) translate(-50%, -50%)";
    }

    function render() {
      if (!allowed()) {
        running = false;
        return;
      }

      var dx = mouse.x - ringPos.x;
      var dy = mouse.y - ringPos.y;

      if (Math.abs(dx) < 0.1 && Math.abs(dy) < 0.1) {
        ringPos.x = mouse.x;
        ringPos.y = mouse.y;
        place(ring, ringPos.x, ringPos.y);
        running = false;
        return;
      }

      ringPos.x += dx * 0.15;
      ringPos.y += dy * 0.15;
      place(ring, ringPos.x, ringPos.y);
      window.requestAnimationFrame(render);
    }

    function start() {
      if (running) return;
      running = true;
      window.requestAnimationFrame(render);
    }

    function setState(next) {
      if (next === state) return;
      state = next;

      var heading = next === "heading";
      var text = next === "text";

      dot.classList.toggle("is-heading", heading);
      ring.classList.toggle("is-heading", heading);
      dot.classList.toggle("is-text", text);
      ring.classList.toggle("is-text", text);
    }

    function show() {
      dot.classList.add("is-active");
      ring.classList.add("is-active");
    }

    function hide() {
      dot.classList.remove("is-active");
      ring.classList.remove("is-active");
    }

    function resolve(el) {
      if (!(el instanceof Element) || el.closest(".cursor, .cursor-ring")) {
        return "";
      }
      if (el.closest(HEADING_SELECTOR)) return "heading";
      if (el.closest(TEXT_SELECTOR)) return "text";
      return "";
    }

    function applyPreference() {
      if (!allowed()) {
        root.classList.remove("cursor-ready");
        hide();
        setState("");
        dot.style.transform = "";
        ring.style.transform = "";
        seen = false;
        running = false;
        return;
      }

      if (seen) show();
    }

    document.addEventListener(
      "pointermove",
      function (event) {
        if (!allowed()) return;
        if (event.pointerType && event.pointerType !== "mouse") return;

        mouse.x = event.clientX;
        mouse.y = event.clientY;

        if (!seen) {
          seen = true;
          ringPos.x = mouse.x;
          ringPos.y = mouse.y;
          place(ring, ringPos.x, ringPos.y);
          /* Native pointer goes away only once the custom one is live */
          root.classList.add("cursor-ready");
        }

        /* Re-shows after a window blur or a leave/return cycle */
        show();
        place(dot, mouse.x, mouse.y);
        start();
      },
      { passive: true }
    );

    /* Delegated hover detection: the topmost element decides the state,
       so nested spans inside a link or button never flicker or stick. */
    document.addEventListener(
      "pointerover",
      function (event) {
        if (!allowed()) return;
        if (event.pointerType && event.pointerType !== "mouse") return;
        setState(resolve(event.target));
      },
      { passive: true }
    );

    document.addEventListener(
      "pointerout",
      function (event) {
        if (!allowed()) return;
        if (event.relatedTarget) return;
        setState("");
        hide();
      },
      { passive: true }
    );

    document.addEventListener(
      "pointerdown",
      function (event) {
        if (!allowed()) return;
        if (event.pointerType && event.pointerType !== "mouse") return;
        setState(resolve(event.target));
      },
      { passive: true }
    );

    window.addEventListener("blur", function () {
      setState("");
      hide();
    });

    if (finePointer.addEventListener) {
      finePointer.addEventListener("change", applyPreference);
    }

    if (motionQuery.addEventListener) {
      motionQuery.addEventListener("change", applyPreference);
    }

    applyPreference();
  })();

  /* ---------------------------------------------------------------
     Quiet reveal for section blocks
  ---------------------------------------------------------------- */
  var revealItems = document.querySelectorAll("[data-reveal]");
  var reduceMotion = prefersReducedMotion();

  if (!revealItems.length) return;

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach(function (item) {
      item.classList.add("is-visible");
    });
    return;
  }

  root.classList.add("reveal-ready");

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
  );

  revealItems.forEach(function (item) {
    observer.observe(item);
  });
});
