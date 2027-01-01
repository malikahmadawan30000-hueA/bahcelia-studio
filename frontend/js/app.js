// Shared layout, data and cart for every store page.
window.B = (() => {
  const URL_ = "https://lkqxltsizpjqftoujuqo.supabase.co";
  const sb = window.supabase && window.bahceliaSupabase;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const money = n => "Rs. " + Number(n || 0).toLocaleString("en-PK");
  const param = k => new URLSearchParams(location.search).get(k);
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };
  const CAT_IMG = { plants: "indoor-plants", pots: "botanical", seeds: "gardening", custom: "modern-garden", bags: "open-garden", care: "plant-care" };
  const catImg = c => c.image_url || `assets/thumb/s-${CAT_IMG[c.slug] || "botanical"}.webp`;
  const BANNERS = [
    { image: "assets/hero1.webp", small: "assets/hero1-s.webp", title: "Plants for every room", text: "Fresh greenery for home and office.", link: "category.html?c=plants", button: "Shop plants" },
    { image: "assets/hero2.webp", small: "assets/hero2-s.webp", title: "Pots that complete the look", text: "Ceramic, terracotta and custom pots.", link: "category.html?c=pots", button: "Shop pots" },
    { image: "assets/hero3.webp", small: "assets/hero3-s.webp", title: "Keep them thriving", text: "Soil, tools and simple care tips.", link: "category.html?c=care", button: "Shop care" }];
  const DEFAULTS = { support_email: "support@bahcelia.studio", shipping_fee: 250, announcement: "", phone: "", whatsapp: "+923037958066", zones: [], banners: [], images: {}, instagram: "", facebook: "", tiktok: "", color_main: "#1f7a45", color_accent: "#c2410c", hide: [],
    content: {"tagline": "Where nature meets design.", "about_intro": "Bahcelia Studio is a plant and pottery studio. We bring together plants, pots, seeds and growing essentials, and design pieces that make homes, offices and celebrations feel alive.", "about_meaning": "Our name is inspired by the Turkish word “bahçe”, which means garden. “Bahçeli” describes a place that has a garden. That is the idea behind Bahcelia: bringing a little garden into every space.", "about_story": "Bahcelia began as a university project. We had to build a website and work on an innovation project, and instead of leaving it as an assignment, we decided to launch it as a real startup.", "gifts_intro": "Give something that keeps growing. Our wedding gift packs bring pots and greenery together as one complete present.", "gifts_decor": "Decorating a wedding or event? We make small, pretty customised pots for tables, entrances and guest favours, with names or a short message.", "perk1": "Cash on delivery | Pay when it arrives", "perk2": "Order tracking | From your account", "perk3": "Wedding gift packs | Custom made for you", "perk4": "Friendly support | Call or WhatsApp us"} };
  const text = (s, key) => s.content?.[key] ?? DEFAULTS.content[key];

  function toast(text) {
    $(".toast")?.remove();
    const t = document.body.appendChild(Object.assign(document.createElement("div"), { className: "toast", textContent: text }));
    t.setAttribute("role", "status");
    setTimeout(() => t.remove(), 3500);
  }
  const must = ({ data, error }) => { if (error) throw error; return data; };

  // ---------- catalogue (cached so pages paint instantly) ----------
  let data = store.get("bahceliaCatalog", null);
  async function load() {
    if (!sb) throw new Error("Could not load the store. Check your connection and refresh.");
    const [c, p, s] = await Promise.all([
      sb.from("categories").select("id,name,slug,description,image_url").eq("is_active", true).order("display_order"),
      sb.from("products").select("id,category_id,name,slug,description,price,compare_at_price,image_url,stock_quantity,delivery_fee,is_featured,created_at,gallery,rating_avg,rating_count").eq("is_active", true).order("id"),
      sb.from("site_content").select("content_value").eq("content_key", "store").maybeSingle()
    ]);
    data = { at: Date.now(), categories: must(c), products: must(p), settings: { ...DEFAULTS, ...(s.data?.content_value || {}) } };
    store.set("bahceliaCatalog", data);
    store.set("bahceliaImages", data.settings.images || {});
    return data;
  }

  // ---------- cart and wishlist ----------
  const cart = () => store.get("bahceliaCart", []).filter(i => i.id && i.quantity > 0);
  function setCart(items) { store.set("bahceliaCart", items); counts(); }
  function add(id, qty = 1) {
    const product = data?.products.find(p => p.id === id);
    if (!product || product.stock_quantity < 1) return toast("Sorry, this item is out of stock.");
    const items = cart(), found = items.find(i => i.id === id);
    const want = (found?.quantity || 0) + qty, max = Math.min(20, product.stock_quantity);
    if (found) found.quantity = Math.min(max, want); else items.push({ id, quantity: Math.min(max, qty) });
    setCart(items);
    toast(want > max ? `Only ${max} available.` : `${product.name} added to cart`);
  }
  const wishes = () => store.get("bahceliaWish", []);
  function counts() {
    const n = cart().reduce((t, i) => t + i.quantity, 0);
    $$("[data-cart]").forEach(e => e.textContent = n);
    $$("[data-wish]").forEach(e => e.textContent = wishes().length);
  }
  const off = p => Number(p.compare_at_price) > Number(p.price) ? Math.round((1 - p.price / p.compare_at_price) * 100) : 0;
  const priceHtml = p => `<div class="price">${money(p.price)}${off(p) ? ` <s>${money(p.compare_at_price)}</s>` : ""}</div>`;

  const stars = (value, count) => count ? `<div class="stars" role="img" aria-label="${value} out of 5 stars"><i style="--r:${value}">★★★★★</i><small>${Number(value).toFixed(1)} (${count})</small></div>` : "";

  // ---------- SEO ----------
  function seo({ title, description, image, path, data: ld } = {}) {
    if (title) document.title = `${title} | Bahcelia Studio`;
    const desc = (description || $('meta[name="description"]')?.content || "").slice(0, 160);
    const url = new URL(path || location.pathname.replace(/index\.html$/, ""), location.origin).href;
    const set = (selector, tag, attrs) => Object.entries(attrs).forEach(([k, v]) =>
      (document.head.querySelector(selector) || document.head.appendChild(Object.assign(document.createElement(tag), { [tag === "meta" ? "name" : "rel"]: "" }))).setAttribute(k, v));
    set('meta[name="description"]', "meta", { name: "description", content: desc });
    set('link[rel="canonical"]', "link", { rel: "canonical", href: url });
    for (const [k, v] of Object.entries({ "og:type": "website", "og:site_name": "Bahcelia Studio", "og:title": document.title, "og:description": desc, "og:url": url, "og:image": new URL(image || "assets/hero1.webp", location.origin + "/").href }))
      set(`meta[property="${k}"]`, "meta", { property: k, content: v });
    if (ld) {
      const node = $("#ld") || document.head.appendChild(Object.assign(document.createElement("script"), { id: "ld", type: "application/ld+json" }));
      node.textContent = JSON.stringify(ld);
    }
  }
  const card = p => `<article class="card">${p.stock_quantity < 1 ? '<span class="tag">Sold out</span>' : off(p) ? `<span class="tag sale">${off(p)}% OFF</span>` : p.is_featured ? '<span class="tag">Featured</span>' : ""}
    <button class="heart" data-heart="${p.id}" aria-label="Save to wishlist" aria-pressed="${wishes().includes(p.id)}">${wishes().includes(p.id) ? "♥" : "♡"}</button>
    <a href="product.html?p=${encodeURIComponent(p.slug)}"><img src="${esc(p.image_url || "assets/thumb/botanical.webp")}" alt="${esc(p.name)}" width="480" height="480" loading="lazy" decoding="async"></a>
    <div class="in"><h3><a href="product.html?p=${encodeURIComponent(p.slug)}">${esc(p.name)}</a></h3>${stars(p.rating_avg, p.rating_count)}${priceHtml(p)}
    <button class="btn sm" data-add="${p.id}" ${p.stock_quantity < 1 ? "disabled" : ""}>Add to cart</button></div></article>`;

  // ---------- session ----------
  let me = null;
  const ready = (async () => {
    if (!sb) return null;
    try {
      const { data: s } = await sb.auth.getSession();
      if (!s.session) return null;
      const user = s.session.user;
      const profile = must(await sb.from("profiles").select("full_name,role,phone,address,avatar_url").eq("id", user.id).maybeSingle()) || {};
      return (me = { user, profile, admin: profile.role === "admin" });
    } catch (e) { console.error(e); return null; }
  })();
  async function logout() {
    const { error } = await sb.auth.signOut();
    if (error) return toast("Logout failed. Please try again.");
    location.href = "index.html";
  }

  const wa = (s = data?.settings || DEFAULTS, text = "Assalam o alaikum! I have a question about Bahcelia Studio.") => {
    const number = String(s.whatsapp || "").replace(/\D/g, "");
    return number ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : "";
  };
  function reveal() {
    if (!window.IntersectionObserver || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in-view"); seen.unobserve(e.target); } }), { rootMargin: "80px" });
    $$(".card:not(.anim), .cats a:not(.anim), .perks .box:not(.anim)").forEach(el => { el.classList.add("anim"); seen.observe(el); });
  }

  // ---------- header, drawer, footer ----------
  function chrome() {
    const d = data || { categories: [], settings: DEFAULTS }, s = d.settings, page = document.body.dataset.page;
    const active = page === "category" ? param("c") : "";
    const links = d.categories.map(c => `<a href="category.html?c=${encodeURIComponent(c.slug)}" class="${c.slug === active ? "on" : ""}">${esc(c.name)}</a>`).join("");
    const strip = s.announcement ? `<div class="top"><div class="wrap">${esc(s.announcement)}</div></div>` : "";
    $("#header").innerHTML = `${strip}
      <header class="main"><div class="wrap bar"><button class="ham" aria-label="Open menu">☰</button><a class="logo" href="index.html"><img src="assets/logo.webp" alt="Bahcelia Studio" width="132" height="42"></a>
      <form class="search" action="shop.html" role="search"><select name="c" aria-label="Category"><option value="">All categories</option>${d.categories.map(c => `<option value="${esc(c.slug)}">${esc(c.name)}</option>`).join("")}</select><input type="search" name="q" placeholder="Search plants, pots, seeds" aria-label="Search" value="${esc(param("q") || "")}"><button>Search</button></form>
      <div class="acts">${me ? '<button class="auth" data-logout>Logout</button>' : '<a class="auth" href="login.html">Sign in</a>'}<a href="account.html" aria-label="My account">👤 <span class="wide">${me ? "My account" : "Account"}</span></a><a href="wishlist.html" class="wide" aria-label="Wishlist">♡ <span class="badge" data-wish>0</span></a><a href="cart.html" aria-label="Cart">🛒 <span class="badge" data-cart>0</span></a></div></div>
      <nav class="wrap catnav"><a href="index.html">Home</a><a href="shop.html">All products</a><a href="offers.html" class="hot">Sale</a><a href="gifts.html">Wedding gifts</a>${links.replace(/<a href="category.html\?c=wedding"[^>]*>[^<]*<\/a>/, "")}<a href="care.html">Care tips</a><a href="about.html">About</a><a href="contact.html">Contact</a></nav></header>
      <div class="shade" hidden></div><aside class="drawer" aria-label="Menu"><a href="index.html"><img src="assets/logo.webp" alt="Bahcelia Studio" width="170" height="54"></a><a href="index.html">Home</a><details><summary>Categories</summary>${links}</details>
      <a href="shop.html">All products</a><a href="offers.html">Sale and offers</a><a href="gifts.html">Wedding gifts</a><a href="wishlist.html">Wishlist</a><a href="cart.html">Cart</a><a href="account.html">My account</a><a href="account.html#orders">Track order</a>${me?.admin ? '<a href="admin.html"><b>Admin panel</b></a>' : ""}
      <a href="care.html">Care tips</a><a href="about.html">About</a><a href="contact.html">Contact</a><a href="faq.html">Help and FAQs</a>${me ? '<button class="logout" data-logout>Logout</button>' : '<a href="login.html">Sign in</a><a href="register.html">Create account</a>'}</aside>`;
    $("#footer").innerHTML = `<footer><div class="wrap"><div><img class="flogo" src="assets/logo.webp" alt="Bahcelia Studio" width="150" height="48" loading="lazy"><p>${esc(text(s, "tagline"))}</p><p><a href="mailto:${esc(s.support_email)}">✉ ${esc(s.support_email)}</a>${s.phone ? `<a href="tel:${esc(s.phone.replace(/[^+\d]/g, ""))}">☎ ${esc(s.phone)}</a>` : ""}${[["instagram", "Instagram"], ["facebook", "Facebook"], ["tiktok", "TikTok"]].filter(([k]) => /^https:\/\//.test(s[k])).map(([k, n]) => `<a href="${esc(s[k])}" target="_blank" rel="noopener">${n}</a>`).join("")}</p></div>
      <div><h3>Shop</h3>${links}</div><div><h3>Help</h3><a href="contact.html">Contact us</a><a href="gifts.html">Wedding gifts</a><a href="faq.html">FAQs</a><a href="care.html">Care tips</a><a href="about.html">About</a></div>
      <div><h3>Account</h3><a href="account.html">My account</a><a href="account.html#orders">My orders</a><a href="cart.html">Cart</a><a href="wishlist.html">Wishlist</a></div></div></footer>
      ${wa(s) ? `<a class="wa" href="${wa(s)}" target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp"><svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"><path d="M16 4a12 12 0 0 0-10.3 18.1L4 28l6.1-1.6A12 12 0 1 0 16 4Z"/><path d="M11.5 10.5c-1 1-1 3 .8 5.500s4.400 4.800 7 5.500c1.400.3 2.700-.6 2.700-1.800l-3-1.500-1.400 1.400c-1.900-.8-3.500-2.400-4.400-4.200l1.300-1.400-1.300-3c-.6-.2-1.200 0-1.700.5Z"/></svg></a>` : ""}
      <nav class="bottom">${[["index.html", "⌂", "Home", "home"], ["shop.html", "▦", "Shop", "shop"], ["cart.html", "🛒", 'Cart (<span data-cart>0</span>)', "cart"], ["account.html", "👤", "Account", "account"]].map(([h, i, n, k]) => `<a href="${h}" class="${page === k ? "on" : ""}"><b>${i}</b>${n}</a>`).join("")}</nav>`;
    counts();
  }

  const drawer = open => { $(".drawer")?.classList.toggle("open", open); const s = $(".shade"); if (s) s.hidden = !open; };
  addEventListener("keydown", e => e.key === "Escape" && drawer(false));
  const up = Object.assign(document.createElement("button"), { className: "up", textContent: "↑", hidden: true, onclick: () => scrollTo({ top: 0, behavior: "smooth" }) });
  up.setAttribute("aria-label", "Back to top"); document.body.append(up);
  addEventListener("scroll", () => up.hidden = scrollY < 700, { passive: true });
  addEventListener("click", e => {
    const t = e.target.closest("[data-add],[data-heart],[data-logout],.ham,.shade");
    if (!t) return;
    if (t.matches(".ham")) drawer(true);
    else if (t.matches(".shade")) drawer(false);
    else if (t.hasAttribute("data-logout")) logout();
    else if (t.dataset.add) add(Number(t.dataset.add));
    else {
      const id = Number(t.dataset.heart), list = wishes(), on = !list.includes(id);
      store.set("bahceliaWish", on ? [...list, id] : list.filter(x => x !== id));
      t.textContent = on ? "♥" : "♡"; t.setAttribute("aria-pressed", on);
      counts(); dispatchEvent(new Event("wishchange"));
    }
  });

  // Paints from cache at once; repaints only if the fresh data is different.
  function page(render) {
    let shown = "", animated = false;
    const paint = () => {
      const next = JSON.stringify([data.categories, data.products, data.settings]);
      if (next === shown) return;
      shown = next; theme(); chrome(); render?.(data); counts(); applyImages(data.settings.images);
      if (!animated) { animated = true; reveal(); }
      loader(false);
    };
    if (data) paint(); else { chrome(); applyImages(); }
    // Recent copy is reused, so browsing does not hit the database on every click.
    const recent = data && Date.now() - data.at < 60000;
    const fresh = (recent ? Promise.resolve() : load().then(paint)).catch(e => {
      loader(false);
      console.error(e);
      toast(data ? "Showing saved items. Could not refresh." : "Could not load products.");
      if (!data) $("main").insertAdjacentHTML("afterbegin", '<div class="box err">Could not load the store. Check your internet and <a href="" class="link">try again</a>.</div>');
    });
    ready.then(u => { if (u) { chrome(); applyImages(data?.settings.images); } });
    return fresh;
  }
  function theme() {
    const s = data.settings;
    for (const [name, value] of [["--g", s.color_main], ["--accent", s.color_accent]])
      if (/^#[0-9a-f]{6}$/i.test(value)) document.documentElement.style.setProperty(name, value);
  }

  return { BANNERS, stars, text, wa, off, priceHtml, seo, sb, $, $$, esc, money, param, store, toast, must, page, cart, setCart, add, card, wishes, catImg, ready, logout, chrome, DEFAULTS, URL: URL_, get data() { return data; }, get me() { return me; } };
})();
