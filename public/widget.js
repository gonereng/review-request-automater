/*!
 * Review Requests: Google review widget.
 *
 *   <div data-review-widget="YOUR_WIDGET_KEY" data-layout="cards" data-theme="light"></div>
 *   <script src="https://YOUR-APP/widget.js" defer></script>
 *
 * Options (data attributes on the div):
 *   data-layout  "cards" (default), "list" or "badge"
 *   data-theme   "light" (default), "dark" or "auto" (follows the visitor's system setting)
 *   data-lang    language for Google's text, e.g. "de" or "pt-BR" (default "en")
 *
 * Built to follow Google's Places API display rules: Google Maps logo, author name, photo and
 * profile link, a link to each review on Google Maps, unfiltered reviews in Google's order,
 * and a notice explaining that order. Reviews are loaded fresh on every view and never stored.
 * Everything renders inside a shadow root, so the host page's CSS can't break it.
 */
(function () {
  "use strict";
  if (window.ReviewRequestsWidget) {
    window.ReviewRequestsWidget.init();
    return;
  }

  var script = document.currentScript;
  var BASE = script && script.src ? new URL(script.src).origin : "";
  var POLICY_URL = "https://support.google.com/contributionpolicy/answer/7422880";
  var STAR = "M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z";

  var CSS =
    ":host{all:initial;display:block;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;line-height:1.5;color:var(--fg)}" +
    ":host{--bg:#fff;--fg:#1f1f1f;--muted:#5e5e5e;--line:#e3e3e3;--card:#f8f8f8;--accent:#1a73e8;--star:#fbbc04;--star-off:#dadce0}" +
    ":host([data-theme=dark]){--bg:#1f1f1f;--fg:#f1f1f1;--muted:#b5b5b5;--line:#3c3c3c;--card:#2a2a2a;--accent:#8ab4f8;--star-off:#5f6368}" +
    "@media (prefers-color-scheme:dark){:host([data-theme=auto]){--bg:#1f1f1f;--fg:#f1f1f1;--muted:#b5b5b5;--line:#3c3c3c;--card:#2a2a2a;--accent:#8ab4f8;--star-off:#5f6368}}" +
    "*{box-sizing:border-box}a{color:var(--accent);text-decoration:none}a:hover{text-decoration:underline}" +
    // Set text styles on our own top-level elements: the host page's styles can reach the shadow host and be inherited from it.
    ".box,.plain{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;line-height:1.5;color:var(--fg);text-align:left;letter-spacing:normal}" +
    ".box{background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:16px;max-width:100%}" +
    ".head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px}" +
    ".summary{display:flex;align-items:center;gap:10px;flex-wrap:wrap}" +
    ".score{font-size:28px;font-weight:600;line-height:1}" +
    ".count{color:var(--muted);font-size:13px}" +
    ".logo{display:block;padding:10px 10px 5px 0}.logo img{display:block;height:18px;width:auto}" +
    ".logo-dark{display:none}:host([data-theme=dark]) .logo-light{display:none}:host([data-theme=dark]) .logo-dark{display:block}" +
    "@media (prefers-color-scheme:dark){:host([data-theme=auto]) .logo-light{display:none}:host([data-theme=auto]) .logo-dark{display:block}}" +
    ".stars{display:inline-flex;gap:1px;vertical-align:middle}.stars svg{width:16px;height:16px}" +
    ".btn{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:8px 16px;font-weight:500;font-size:14px;background:var(--accent);color:var(--bg)!important;text-decoration:none!important;white-space:nowrap}" +
    ".btn:hover{filter:brightness(1.08)}" +
    ".reviews{display:flex;gap:12px;margin-top:14px}" +
    ".cards .reviews{overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:6px}" +
    ".cards .review{flex:0 0 min(300px,85%);scroll-snap-align:start}" +
    ".list .reviews{flex-direction:column}" +
    ".review{background:var(--card);border-radius:10px;padding:14px;display:flex;flex-direction:column;gap:8px}" +
    ".author{display:flex;align-items:center;gap:10px;min-width:0}" +
    ".author>a{display:block;flex:none}" +
    ".avatar{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;flex:none;object-fit:cover;background:var(--line);color:var(--muted);font-weight:600}" +
    ".name{font-weight:600;color:var(--fg);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block}" +
    ".meta{color:var(--muted);font-size:12px}" +
    ".text{white-space:pre-line;overflow-wrap:anywhere}" +
    ".clamp{display:-webkit-box;-webkit-line-clamp:6;-webkit-box-orient:vertical;overflow:hidden}" +
    ".more{background:none;border:0;padding:0;color:var(--accent);font:inherit;cursor:pointer;align-self:flex-start}" +
    ".links{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px;margin-top:auto}.links a{color:var(--muted)}" +
    ".notice{margin-top:12px;color:var(--muted);font-size:12px}.notice a{color:var(--muted);text-decoration:underline}" +
    ".badge{display:inline-flex;flex-direction:column;gap:6px}" +
    ".badge .summary{gap:8px}.badge .score{font-size:22px}" +
    ".plain{display:inline-flex}";

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) for (var k in attrs) if (attrs[k] != null) {
      if (k === "text") node.textContent = attrs[k];
      else node.setAttribute(k, attrs[k]);
    }
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }

  /** Only https links from the API are used, as a second line of defence. */
  function safe(url) { return typeof url === "string" && url.indexOf("https://") === 0 ? url : null; }

  function link(url, text, cls) {
    var u = safe(url);
    if (!u) return el("span", { class: cls, text: text });
    return el("a", { href: u, target: "_blank", rel: "noopener noreferrer", class: cls, text: text });
  }

  function stars(rating) {
    var wrap = el("span", { class: "stars", role: "img", "aria-label": rating.toFixed(1) + " out of 5 stars" });
    for (var i = 1; i <= 5; i++) {
      var fill = Math.max(0, Math.min(1, rating - (i - 1)));
      var id = "g" + Math.random().toString(36).slice(2);
      var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("aria-hidden", "true");
      svg.innerHTML =
        '<defs><linearGradient id="' + id + '"><stop offset="' + fill * 100 + '%" stop-color="var(--star)"/>' +
        '<stop offset="' + fill * 100 + '%" stop-color="var(--star-off)"/></linearGradient></defs>' +
        '<path fill="url(#' + id + ')" d="' + STAR + '"/>';
      wrap.appendChild(svg);
    }
    return wrap;
  }

  function logo() {
    // Google's official, unmodified "Google Maps" logo: gray on light, white on dark backgrounds.
    return el("span", { class: "logo", translate: "no" }, [
      el("img", { class: "logo-light", src: BASE + "/widget/google-maps-logo-gray.svg", alt: "Google Maps", width: "98", height: "18" }),
      el("img", { class: "logo-dark", src: BASE + "/widget/google-maps-logo-white.svg", alt: "Google Maps", width: "98", height: "18" }),
    ]);
  }

  function reviewButton(data, label) {
    return link(data.business.writeReviewUrl, label || "Write a review", "btn");
  }

  function summary(data) {
    var p = data.place;
    var parts = [];
    if (p.rating != null) parts.push(el("span", { class: "score", text: p.rating.toFixed(1) }), stars(p.rating));
    if (p.totalReviews != null) {
      var txt = p.totalReviews.toLocaleString() + (p.totalReviews === 1 ? " review" : " reviews");
      parts.push(p.mapsUrl ? link(p.mapsUrl, txt, "count") : el("span", { class: "count", text: txt }));
    }
    return el("div", { class: "summary" }, parts);
  }

  function reviewCard(r, lang) {
    var avatar = safe(r.authorPhotoUrl)
      ? el("img", { class: "avatar", src: r.authorPhotoUrl, alt: "", loading: "lazy", referrerpolicy: "no-referrer" })
      : el("span", { class: "avatar", "aria-hidden": "true", text: (r.authorName || "?").trim().charAt(0).toUpperCase() });
    var profile = safe(r.authorUrl);
    // Google requires the author's photo, name and profile link with each review.
    var photo = profile
      ? el("a", { href: profile, target: "_blank", rel: "noopener noreferrer", "aria-hidden": "true", tabindex: "-1" }, [avatar])
      : avatar;
    var name = profile ? link(profile, r.authorName, "name") : el("span", { class: "name", text: r.authorName });
    var authorLine = el("div", { class: "author" }, [
      photo,
      el("div", { style: "min-width:0" }, [name, el("div", { class: "meta" }, [stars(r.rating), document.createTextNode(" " + r.relativeTime)])]),
    ]);

    var children = [authorLine];
    if (r.visitDate) {
      var visited = new Date(r.visitDate.year, r.visitDate.month - 1, 1);
      var when;
      try { when = visited.toLocaleDateString(lang, { month: "long", year: "numeric" }); } catch { when = visited.toLocaleDateString("en", { month: "long", year: "numeric" }); }
      children.push(el("div", { class: "meta", text: "Visited in " + when }));
    }
    if (r.text) {
      var text = el("div", { class: "text clamp", text: r.text });
      children.push(text);
      if (r.text.length > 280) {
        var more = el("button", { class: "more", type: "button", text: "Read more" });
        more.addEventListener("click", function () { text.classList.remove("clamp"); more.remove(); });
        children.push(more);
      }
    }
    if (r.translated) children.push(el("div", { class: "meta", text: "Translated by Google" }));
    children.push(el("div", { class: "links" }, [
      safe(r.reviewUrl) ? link(r.reviewUrl, r.translated ? "See original on Google Maps" : "View on Google Maps") : null,
      safe(r.flagUrl) ? link(r.flagUrl, "Report review") : null,
    ]));
    return el("article", { class: "review" }, children);
  }

  function notice() {
    return el("p", { class: "notice" }, [
      document.createTextNode("Up to 5 reviews, selected and ordered by Google by relevance. Google doesn't verify reviews, but checks for and removes fake content. "),
      link(POLICY_URL, "Learn more"),
    ]);
  }

  function render(root, data, opts) {
    root.textContent = "";
    var style = el("style", { text: CSS });
    root.appendChild(style);

    if (data.mode !== "full" || !data.place) {
      root.appendChild(el("div", { class: "plain" }, [reviewButton(data, "Review us on Google")]));
      return;
    }

    if (opts.layout === "badge") {
      root.appendChild(el("div", { class: "box badge" }, [logo(), summary(data), reviewButton(data)]));
      return;
    }

    var head = el("div", { class: "head" }, [el("div", null, [logo(), summary(data)]), reviewButton(data)]);
    var list = el("div", { class: "reviews" }, data.reviews.map(function (r) { return reviewCard(r, opts.lang); }));
    root.appendChild(el("section", { class: "box " + (opts.layout === "list" ? "list" : "cards"), "aria-label": "Google reviews" }, [head, data.reviews.length ? list : null, notice()]));
  }

  function load(host) {
    if (host.getAttribute("data-rr-ready")) return;
    host.setAttribute("data-rr-ready", "1");
    var key = host.getAttribute("data-review-widget") || "";
    var opts = {
      layout: host.getAttribute("data-layout") || "cards",
      lang: host.getAttribute("data-lang") || "en",
    };
    var theme = host.getAttribute("data-theme");
    if (theme !== "dark" && theme !== "auto") theme = "light";

    var shadowHost = el("div", { "data-theme": theme });
    host.appendChild(shadowHost);
    var root = shadowHost.attachShadow ? shadowHost.attachShadow({ mode: "open" }) : shadowHost;

    var url = BASE + "/api/widget/" + encodeURIComponent(key) + "?lang=" + encodeURIComponent(opts.lang);
    fetch(url, { credentials: "omit" })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) { if (data) render(root, data, opts); })
      .catch(function () { /* leave the page as it was */ });
  }

  /** Loads each widget only when it's about to scroll into view: every view is a billed Google call. */
  function init() {
    var hosts = document.querySelectorAll("[data-review-widget]:not([data-rr-ready]):not([data-rr-watch])");
    if (!("IntersectionObserver" in window)) { hosts.forEach(load); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); load(e.target); } });
    }, { rootMargin: "200px" });
    hosts.forEach(function (h) { h.setAttribute("data-rr-watch", "1"); io.observe(h); });
  }

  window.ReviewRequestsWidget = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
