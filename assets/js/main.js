// Stellar Orbit — theme switch, mobile menu, hero parallax.
(function () {
  var root = document.documentElement;
  var t = document.getElementById("theme");
  var mb = document.getElementById("mb");
  var menu = document.getElementById("menu");
  var meta = document.querySelector('meta[name="theme-color"]');

  function sync() {
    var dark = root.classList.contains("dk");
    if (t) t.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    if (meta) meta.setAttribute("content", dark ? "#02050D" : "#ffffff");
  }
  if (t) t.addEventListener("click", function () {
    var dark = root.classList.toggle("dk");
    try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch (e) {}
    sync();
  });
  sync();

  function setMenu(open) {
    menu.hidden = !open;
    mb.setAttribute("aria-expanded", String(open));
    mb.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  if (mb && menu) {
    mb.addEventListener("click", function () { setMenu(menu.hidden); });
    menu.addEventListener("click", function (e) { if (e.target.tagName === "A") setMenu(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) { setMenu(false); mb.focus(); } });
  }

  // Reveal sections as they scroll into view.
  var rv = document.querySelectorAll(".rv");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.12 });
    rv.forEach(function (el) { io.observe(el); });
  } else {
    rv.forEach(function (el) { el.classList.add("in"); });
  }

  // Soft spotlight that follows the cursor on business cards.
  if (window.matchMedia("(hover: hover)").matches) {
    document.querySelectorAll(".biz-card").forEach(function (c) {
      c.addEventListener("mousemove", function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty("--mx", (e.clientX - r.left) + "px");
        c.style.setProperty("--my", (e.clientY - r.top) + "px");
        c.classList.add("on");
      });
      c.addEventListener("mouseleave", function () { c.classList.remove("on"); });
    });
  }

  // Live "open now" status, based on India time (Mon–Sat, 10:00–18:30 IST).
  var hours = document.getElementById("hours"), hoursTxt = document.getElementById("hours-txt");
  function updateHours() {
    if (!hours || !hoursTxt || !window.Intl) return;
    try {
      var parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
      var get = function (t) { for (var i = 0; i < parts.length; i++) if (parts[i].type === t) return parts[i].value; return ""; };
      var day = get("weekday"), mins = (+get("hour")) * 60 + (+get("minute"));
      var open = day !== "Sun" && mins >= 600 && mins < 1110;
      var msg = "Open now";
      if (!open) {
        if (day === "Sun" || (day === "Sat" && mins >= 1110)) msg = "Closed · opens Monday 10:00";
        else if (mins < 600) msg = "Closed · opens 10:00";
        else msg = "Closed · opens tomorrow 10:00";
      }
      hoursTxt.textContent = msg;
      hours.classList.toggle("off", !open);
    } catch (e) {}
  }
  updateHours();
  setInterval(updateHours, 60000);

  var yr = document.getElementById("year"); if (yr) yr.textContent = new Date().getFullYear();

  // Copy registration numbers.
  document.querySelectorAll(".cp[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      var v = b.getAttribute("data-copy"), label = b.getAttribute("aria-label");
      function done() {
        b.classList.add("ok"); b.setAttribute("aria-label", "Copied");
        setTimeout(function () { b.classList.remove("ok"); b.setAttribute("aria-label", label); }, 1600);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(done, function () {});
      else {
        var ta = document.createElement("textarea"); ta.value = v; ta.setAttribute("readonly", ""); ta.style.position = "absolute"; ta.style.left = "-9999px";
        document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); done(); } catch (e) {} document.body.removeChild(ta);
      }
    });
  });

  // Milestone cards: arrow buttons scroll the row and disable at either end.
  var row = document.querySelector(".mc-row");
  if (row) {
    var prev = document.querySelector('.mc-btn[data-dir="-1"]'), nxt = document.querySelector('.mc-btn[data-dir="1"]');
    var step = function () { var c = row.querySelector(".mc"); return c ? c.getBoundingClientRect().width + 16 : row.clientWidth; };
    var ends = function () {
      if (prev) prev.disabled = row.scrollLeft <= 2;
      if (nxt) nxt.disabled = row.scrollLeft + row.clientWidth >= row.scrollWidth - 2;
    };
    [prev, nxt].forEach(function (b) {
      if (b) b.addEventListener("click", function () { row.scrollBy({ left: step() * +b.getAttribute("data-dir"), behavior: "smooth" }); });
    });
    row.addEventListener("scroll", ends, { passive: true });
    window.addEventListener("resize", ends);
    ends();
  }

  // Gentle parallax on the hero photo (skipped when reduced motion is requested).
  var bg = document.querySelector(".hero-bg");
  if (bg && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var ticking = false;
    bg.addEventListener("animationend", function () {
      window.addEventListener("scroll", function () {
        if (ticking) return; ticking = true;
        requestAnimationFrame(function () {
          var y = Math.min(window.scrollY, 900);
          bg.style.transform = "translate3d(0," + (y * 0.28) + "px,0)";
          ticking = false;
        });
      }, { passive: true });
    }, { once: true });
  }
})();
