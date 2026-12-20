/* Lamsa — storefront behaviour: language, filtering, quick view, cart. */
(function () {
  "use strict";
  var DATA = window.LAMSA;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var LS_LANG = "lamsa.lang";
  var LS_CART = "lamsa.cart.v1";

  function read(key, fallback) {
    try { var raw = localStorage.getItem(key); return raw === null ? fallback : JSON.parse(raw); }
    catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage blocked: keep going */ }
  }

  var state = {
    lang: read(LS_LANG, "ar") === "en" ? "en" : "ar",
    filter: "all",
    cart: [],
    qvProduct: null,
    qvQty: 1
  };
  var savedCart = read(LS_CART, []);
  if (Array.isArray(savedCart)) {
    state.cart = savedCart.filter(function (line) {
      return line && typeof line.id === "string" && DATA.products.some(function (p) { return p.id === line.id; }) && line.qty > 0;
    }).map(function (line) { return { id: line.id, qty: Math.min(99, Math.max(1, parseInt(line.qty, 10) || 1)) }; });
  }

  var el = {
    header: $("#site-header"),
    menuBtn: $("#menu-toggle"),
    nav: $("#primary-nav"),
    langBtn: $("#lang-toggle"),
    langLabel: $("#lang-label"),
    grid: $("#product-grid"),
    count: $("#result-count"),
    chips: $$(".chip"),
    cartBtn: $("#cart-open"),
    cart: $("#cart"),
    cartItems: $("#cart-items"),
    cartEmpty: $("#cart-empty"),
    cartTotal: $("#cart-total"),
    cartCount: $("#cart-count"),
    cartCountText: $("#cart-count-text"),
    checkout: $("#checkout"),
    cartDemo: $("#cart-demo"),
    quickview: $("#quickview"),
    qvImg: $("#qv-img"),
    qvCat: $("#qv-cat"),
    qvTitle: $("#qv-title"),
    qvPrice: $("#qv-price"),
    qvDesc: $("#qv-desc"),
    qvSpecs: $("#qv-specs"),
    qvQty: $("#qv-qty"),
    qvAdd: $("#qv-add"),
    toast: $("#toast")
  };

  var lastFocus = null;

  function t(key, vars) {
    var entry = DATA.i18n[key];
    var text = entry ? (entry[state.lang] || entry.ar) : key;
    if (vars) { Object.keys(vars).forEach(function (k) { text = text.replace("{" + k + "}", vars[k]); }); }
    return text;
  }

  function money(value) {
    return value.toLocaleString("en-US") + " " + DATA.currency[state.lang];
  }

  function product(id) {
    for (var i = 0; i < DATA.products.length; i++) { if (DATA.products[i].id === id) { return DATA.products[i]; } }
    return null;
  }

  function catLabel(catId) {
    var cat = DATA.categories.filter(function (c) { return c.id === catId; })[0];
    return cat ? t(cat.key) : "";
  }

  function artPath(p) { return "assets/img/" + p.art + ".svg"; }

  /* ---------- language ---------- */
  function applyLang(lang) {
    state.lang = lang;
    write(LS_LANG, lang);
    var root = document.documentElement;
    root.lang = lang;
    root.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = t("meta.title");
    var meta = document.querySelector('meta[name="description"]');
    if (meta) { meta.setAttribute("content", t("meta.desc")); }
    el.langLabel.textContent = lang === "ar" ? "EN" : "عربي";

    $$("[data-i18n]").forEach(function (node) {
      node.textContent = t(node.getAttribute("data-i18n"));
    });
    $$("[data-i18n-attr]").forEach(function (node) {
      node.getAttribute("data-i18n-attr").split(",").forEach(function (pair) {
        var bits = pair.split(":");
        if (bits.length === 2) { node.setAttribute(bits[0].trim(), t(bits[1].trim())); }
      });
    });

    renderGrid();
    renderCart();
    if (state.qvProduct) { fillQuickView(state.qvProduct); }
  }

  /* ---------- grid ---------- */
  function visibleProducts() {
    return DATA.products.filter(function (p) { return state.filter === "all" || p.cat === state.filter; });
  }

  function renderGrid() {
    var items = visibleProducts();
    el.grid.innerHTML = "";
    if (!items.length) {
      var empty = document.createElement("p");
      empty.className = "grid-empty";
      empty.textContent = t("shop.empty");
      el.grid.appendChild(empty);
    }
    items.forEach(function (p) {
      var copy = p[state.lang];
      var card = document.createElement("article");
      card.className = "product-card";
      card.setAttribute("data-id", p.id);
      card.innerHTML =
        '<div class="card-media">' +
          '<img src="' + artPath(p) + '" alt="' + copy.name + ' — ' + copy.tagline + '" width="800" height="800" loading="lazy" decoding="async">' +
          (p.badge ? '<span class="badge">' + t(p.badge) + "</span>" : "") +
          '<button class="quick-btn" type="button" data-quick="' + p.id + '">' + t("card.quick") + "</button>" +
        "</div>" +
        '<div class="card-body">' +
          '<div class="card-top"><h3 class="card-title">' + copy.name + "</h3>" +
          '<p class="card-price">' + money(p.price) + "</p></div>" +
          '<p class="card-tagline">' + copy.tagline + "</p>" +
          '<button class="add-btn" type="button" data-add="' + p.id + '" aria-label="' + t("card.add") + " — " + copy.name + '">' +
            '<span aria-hidden="true">+</span><span class="add-label">' + t("card.add") + "</span>" +
          "</button>" +
        "</div>";
      el.grid.appendChild(card);
    });
    el.count.textContent = items.length === 1 ? t("shop.countOne") : t("shop.count", { n: items.length });
  }

  /* ---------- quick view ---------- */
  function fillQuickView(p) {
    var copy = p[state.lang];
    el.qvImg.src = artPath(p);
    el.qvImg.alt = copy.name + " — " + copy.tagline;
    el.qvCat.textContent = catLabel(p.cat);
    el.qvTitle.textContent = copy.name;
    el.qvPrice.textContent = money(p.price);
    el.qvDesc.textContent = copy.desc;
    el.qvSpecs.innerHTML = "";
    copy.specs.forEach(function (spec) {
      var li = document.createElement("li");
      li.textContent = spec;
      el.qvSpecs.appendChild(li);
    });
    el.qvQty.textContent = String(state.qvQty);
  }

  function openQuickView(id) {
    var p = product(id);
    if (!p) { return; }
    state.qvProduct = p;
    state.qvQty = 1;
    fillQuickView(p);
    lastFocus = document.activeElement;
    el.quickview.hidden = false;
    document.body.classList.add("is-locked");
    requestAnimationFrame(function () { el.quickview.classList.add("is-open"); });
    $(".modal-close", el.quickview).focus();
    document.addEventListener("keydown", onModalKeydown);
  }

  function closeQuickView() {
    if (el.quickview.hidden) { return; }
    el.quickview.classList.remove("is-open");
    document.removeEventListener("keydown", onModalKeydown);
    document.body.classList.remove("is-locked");
    var panel = el.quickview;
    window.setTimeout(function () { panel.hidden = true; state.qvProduct = null; }, 180);
    if (lastFocus && lastFocus.focus) { lastFocus.focus(); }
  }

  function onModalKeydown(e) {
    if (e.key === "Escape") { closeQuickView(); return; }
    if (e.key !== "Tab") { return; }
    var panel = $(".modal-panel", el.quickview);
    var focusables = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', panel)
      .filter(function (n) { return !n.disabled && n.offsetParent !== null; });
    if (!focusables.length) { return; }
    var first = focusables[0], last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ---------- cart ---------- */
  function cartQty() {
    return state.cart.reduce(function (sum, line) { return sum + line.qty; }, 0);
  }
  function cartTotal() {
    return state.cart.reduce(function (sum, line) {
      var p = product(line.id);
      return sum + (p ? p.price * line.qty : 0);
    }, 0);
  }

  function saveCart() { write(LS_CART, state.cart); }

  function addToCart(id, qty) {
    var line = state.cart.filter(function (l) { return l.id === id; })[0];
    if (line) { line.qty = Math.min(99, line.qty + qty); }
    else { state.cart.push({ id: id, qty: Math.max(1, qty) }); }
    saveCart();
    renderCart();
    toast(t("toast.added") + " · " + product(id)[state.lang].name);
    bumpCart();
  }

  function setQty(id, qty) {
    state.cart = state.cart.map(function (l) {
      return l.id === id ? { id: id, qty: Math.max(0, Math.min(99, qty)) } : l;
    }).filter(function (l) { return l.qty > 0; });
    saveCart();
    renderCart();
  }

  function renderCart() {
    var qty = cartQty();
    el.cartCount.textContent = String(qty);
    el.cartCount.classList.toggle("is-empty", qty === 0);
    el.cartCountText.textContent = qty === 0
      ? (state.lang === "ar" ? "السلة فاضية" : "Bag empty")
      : (state.lang === "ar" ? qty + " قطعة في السلة" : qty + " in bag");
    el.cartBtn.setAttribute("aria-label", t("cart.open") + " (" + qty + ")");
    el.cartTotal.textContent = money(cartTotal());
    el.cartEmpty.hidden = state.cart.length > 0;
    el.cartItems.hidden = state.cart.length === 0;
    el.cartItems.innerHTML = "";
    state.cart.forEach(function (line) {
      var p = product(line.id);
      if (!p) { return; }
      var copy = p[state.lang];
      var li = document.createElement("li");
      li.className = "cart-line";
      li.innerHTML =
        '<img class="cart-thumb" src="' + artPath(p) + '" alt="" width="80" height="80" loading="lazy">' +
        '<div class="cart-line-body">' +
          '<p class="cart-line-name">' + copy.name + "</p>" +
          '<p class="cart-line-meta">' + money(p.price) + " · " + t("cart.itemQty") + " " + line.qty + "</p>" +
          '<div class="qty qty-sm" role="group" aria-label="' + t("common.qty") + ' — ' + copy.name + '">' +
            '<button type="button" class="qty-btn" data-dec="' + p.id + '" aria-label="' + t("common.minus") + '">−</button>' +
            '<span aria-live="polite">' + line.qty + "</span>" +
            '<button type="button" class="qty-btn" data-inc="' + p.id + '" aria-label="' + t("common.plus") + '">+</button>' +
          "</div>" +
        "</div>" +
        '<div class="cart-line-end">' +
          '<p class="cart-line-sum">' + money(p.price * line.qty) + "</p>" +
          '<button type="button" class="link-btn" data-remove="' + p.id + '">' + t("cart.remove") + "</button>" +
        "</div>";
      el.cartItems.appendChild(li);
    });
  }

  function bumpCart() {
    el.cartBtn.classList.remove("bump");
    void el.cartBtn.offsetWidth;
    el.cartBtn.classList.add("bump");
  }

  function openCart() {
    lastFocus = document.activeElement;
    el.toast.classList.remove("is-on");
    el.cart.hidden = false;
    document.body.classList.add("is-locked");
    requestAnimationFrame(function () { el.cart.classList.add("is-open"); });
    $(".cart-panel .icon-btn", el.cart).focus();
    document.addEventListener("keydown", onCartKeydown);
  }

  function closeCart() {
    if (el.cart.hidden) { return; }
    el.cart.classList.remove("is-open");
    document.removeEventListener("keydown", onCartKeydown);
    document.body.classList.remove("is-locked");
    window.setTimeout(function () { el.cart.hidden = true; }, 220);
    if (lastFocus && lastFocus.focus) { lastFocus.focus(); }
  }

  function onCartKeydown(e) {
    if (e.key === "Escape") { closeCart(); return; }
    if (e.key !== "Tab") { return; }
    var panel = $(".cart-panel", el.cart);
    var focusables = $$('button, [href], [tabindex]:not([tabindex="-1"])', panel)
      .filter(function (n) { return !n.disabled && n.offsetParent !== null; });
    if (!focusables.length) { return; }
    var first = focusables[0], last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  var toastTimer = null;
  function toast(message) {
    if (!el.cart.hidden) { return; }
    el.toast.textContent = message;
    el.toast.classList.add("is-on");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { el.toast.classList.remove("is-on"); }, 2600);
  }

  /* ---------- events ---------- */
  el.langBtn.addEventListener("click", function () {
    applyLang(state.lang === "ar" ? "en" : "ar");
  });

  el.chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      state.filter = chip.getAttribute("data-filter");
      el.chips.forEach(function (c) {
        var active = c === chip;
        c.classList.toggle("is-active", active);
        c.setAttribute("aria-pressed", active ? "true" : "false");
      });
      el.grid.classList.add("is-swapping");
      window.setTimeout(function () { renderGrid(); el.grid.classList.remove("is-swapping"); }, 120);
    });
  });

  el.grid.addEventListener("click", function (e) {
    var quick = e.target.closest("[data-quick]");
    if (quick) { openQuickView(quick.getAttribute("data-quick")); return; }
    var add = e.target.closest("[data-add]");
    if (add) { addToCart(add.getAttribute("data-add"), 1); }
  });

  $$("[data-close-quickview]").forEach(function (node) {
    node.addEventListener("click", closeQuickView);
  });

  $("#qv-plus").addEventListener("click", function () {
    state.qvQty = Math.min(99, state.qvQty + 1);
    el.qvQty.textContent = String(state.qvQty);
  });
  $("#qv-minus").addEventListener("click", function () {
    state.qvQty = Math.max(1, state.qvQty - 1);
    el.qvQty.textContent = String(state.qvQty);
  });
  el.qvAdd.addEventListener("click", function () {
    if (!state.qvProduct) { return; }
    addToCart(state.qvProduct.id, state.qvQty);
    closeQuickView();
    openCart();
  });

  el.cartBtn.addEventListener("click", openCart);
  $$("[data-close-cart]").forEach(function (node) {
    node.addEventListener("click", closeCart);
  });

  el.cartItems.addEventListener("click", function (e) {
    var inc = e.target.closest("[data-inc]");
    var dec = e.target.closest("[data-dec]");
    var rem = e.target.closest("[data-remove]");
    if (inc) {
      var line = state.cart.filter(function (l) { return l.id === inc.getAttribute("data-inc"); })[0];
      if (line) { setQty(line.id, line.qty + 1); }
    } else if (dec) {
      var line2 = state.cart.filter(function (l) { return l.id === dec.getAttribute("data-dec"); })[0];
      if (line2) { setQty(line2.id, line2.qty - 1); }
    } else if (rem) {
      setQty(rem.getAttribute("data-remove"), 0);
      toast(t("toast.removed"));
    }
  });

  el.checkout.addEventListener("click", function () {
    el.cartDemo.hidden = false;
    toast(t("toast.checkout"));
  });

  el.menuBtn.addEventListener("click", function () {
    var open = el.header.classList.toggle("nav-open");
    el.menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  $$("a", el.nav).forEach(function (link) {
    link.addEventListener("click", function () {
      el.header.classList.remove("nav-open");
      el.menuBtn.setAttribute("aria-expanded", "false");
    });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && el.header.classList.contains("nav-open")) {
      el.header.classList.remove("nav-open");
      el.menuBtn.setAttribute("aria-expanded", "false");
      el.menuBtn.focus();
    }
  });
  window.addEventListener("resize", function () {
    if (window.innerWidth > 900 && el.header.classList.contains("nav-open")) {
      el.header.classList.remove("nav-open");
      el.menuBtn.setAttribute("aria-expanded", "false");
    }
  });

  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) { return; }
    ticking = true;
    window.requestAnimationFrame(function () {
      el.header.classList.toggle("is-scrolled", window.scrollY > 8);
      ticking = false;
    });
  }, { passive: true });

  /* gentle reveal */
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
    var targets = $$(".story-media, .story-copy, .steps li, .quote-grid blockquote, .contact-panel, .section-head");
    targets.forEach(function (node) { node.classList.add("reveal"); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("is-in"); io.unobserve(entry.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    targets.forEach(function (node) { io.observe(node); });
  }

  applyLang(state.lang);
  renderCart();
})();
