// Home, shop, category, product, wishlist, cart and checkout pages.
(() => {
  const { sb, $, $$, esc, money, param, toast, card, catImg, off, priceHtml, seo } = B;
  const page = document.body.dataset.page;
  const grid = list => list.length ? list.map(card).join("") : "";
  const catTiles = d => d.categories.map(c => `<a href="category.html?c=${encodeURIComponent(c.slug)}"><img src="${esc(catImg(c))}" alt="" width="480" height="480" loading="lazy">${esc(c.name)}</a>`).join("");

  // ---------- home ----------
  let slide = 0, timer;
  function home(d) {
    const fallback = [
      { image: "assets/hero1.webp", small: "assets/hero1-s.webp", title: "Plants for every room", text: "Fresh greenery for home and office.", link: "category.html?c=plants", button: "Shop plants" },
      { image: "assets/hero2.webp", small: "assets/hero2-s.webp", title: "Pots that complete the look", text: "Ceramic, terracotta and custom pots.", link: "category.html?c=pots", button: "Shop pots" },
      { image: "assets/hero3.webp", small: "assets/hero3-s.webp", title: "Keep them thriving", text: "Soil, tools and simple care tips.", link: "category.html?c=care", button: "Shop care" }];
    const banners = d.settings.banners?.length ? d.settings.banners : fallback;
    slide = 0; clearInterval(timer);
    $("#side").innerHTML = d.categories.map(c => `<a href="category.html?c=${encodeURIComponent(c.slug)}">${esc(c.name)}</a>`).join("") + '<a href="shop.html">View all products →</a>';
    $("#slides").innerHTML = banners.map((b, i) => `<div class="slide ${i ? "" : "on"}"><picture>${b.small ? `<source media="(max-width:760px)" ${i ? "data-srcset" : "srcset"}="${esc(b.small)}">` : ""}<img ${i ? "data-src" : 'fetchpriority="high" src'}="${esc(b.image)}" alt="" width="1200" height="800"></picture><div><h2>${esc(b.title)}</h2><p>${esc(b.text)}</p><a class="btn hot" href="${esc(/^[a-z-]+\.html/.test(b.link) ? b.link : "shop.html")}">${esc(b.button || "Shop now")}</a></div></div>`).join("")
      + `<div class="dots">${banners.map((_, i) => `<button class="${i ? "" : "on"}" aria-label="Banner ${i + 1}"></button>`).join("")}</div>`;
    const wake = i => $$(".slide")[i].querySelectorAll("[data-src],[data-srcset]").forEach(el => {
      if (el.dataset.srcset) { el.srcset = el.dataset.srcset; delete el.dataset.srcset; }
      if (el.dataset.src) { el.src = el.dataset.src; delete el.dataset.src; }
    });
    const show = n => { slide = n % banners.length; wake(slide); $$(".slide").forEach((s, i) => s.classList.toggle("on", i === slide)); $$(".dots button").forEach((s, i) => s.classList.toggle("on", i === slide)); };
    $$(".dots button").forEach((b, i) => b.onclick = () => show(i));
    if (banners.length > 1) timer = setInterval(() => show(slide + 1), 6000);
    const deals = d.products.filter(off).sort((a, b) => off(b) - off(a));
    $("#sale").hidden = !deals.length;
    $("#deals").innerHTML = grid(deals.slice(0, 5));
    seo({ path: "/", data: { "@context": "https://schema.org", "@type": "Store", name: "Bahcelia Studio", url: location.origin, logo: new URL("favicon-512.png", location.origin).href, image: new URL("assets/hero1.webp", location.origin).href, telephone: d.settings.phone, sameAs: [d.settings.instagram, d.settings.facebook, d.settings.tiktok].filter(Boolean), email: d.settings.support_email, currenciesAccepted: "PKR", paymentAccepted: "Cash on delivery" } });
    const hide = d.settings.hide || [];
    $$(".perks b").forEach((b, i) => { const [title, note] = B.text(d.settings, "perk" + (i + 1)).split("|"); b.textContent = title.trim(); b.parentElement.querySelector(".muted").textContent = (note || "").trim(); });
    $(".perks").hidden = hide.includes("perks");
    $("#featured").closest("section").hidden = hide.includes("featured");
    $("#latest").closest("section").hidden = hide.includes("latest");
    $("#rows").hidden = hide.includes("rows");
    $("#cats").innerHTML = catTiles(d);
    $("#featured").innerHTML = grid(d.products.filter(p => p.is_featured).slice(0, 10));
    $("#latest").innerHTML = grid([...d.products].sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id).slice(0, 10));
    $("#rows").innerHTML = d.categories.map(c => {
      const list = d.products.filter(p => p.category_id === c.id).slice(0, 5);
      return list.length ? `<section><div class="head"><h2>${esc(c.name)}</h2><a href="category.html?c=${encodeURIComponent(c.slug)}" aria-label="See all ${esc(c.name)}">See all →</a></div><div class="grid">${grid(list)}</div></section>` : "";
    }).join("");
  }

  // ---------- shop and category ----------
  function listing(d) {
    const slug = param("c"), cat = d.categories.find(c => c.slug === slug), q = (param("q") || "").trim().toLowerCase();
    if (page === "category" && !cat) { $("#title").textContent = "Category not found"; $("#list").innerHTML = ""; return; }
    const title = cat ? cat.name : q ? `Results for “${param("q")}”` : "All products";
    $("#title").textContent = title; document.title = `${title} | Bahcelia Studio`;
    $("#desc").textContent = cat?.description || "";
    seo({ title, description: cat?.description || `Buy ${(cat?.name || "plants, pots and seeds").toLowerCase()} online from Bahcelia Studio with cash on delivery.`, path: cat ? `category.html?c=${encodeURIComponent(cat.slug)}` : "shop.html" });
    const sel = $("#fcat");
    if (sel) { const keep = sel.options.length > 1 ? sel.value : slug || ""; sel.innerHTML = '<option value="">All categories</option>' + d.categories.map(c => `<option value="${esc(c.slug)}">${esc(c.name)}</option>`).join(""); sel.value = keep; }
    const draw = () => {
      const chosen = cat || d.categories.find(c => c.slug === sel?.value);
      const min = Number($("#min").value) || 0, max = Number($("#max").value) || Infinity;
      const list = d.products.filter(p => (!chosen || p.category_id === chosen.id) && (!q || `${p.name} ${p.description}`.toLowerCase().includes(q)) && p.price >= min && p.price <= max && (!$("#stock").checked || p.stock_quantity > 0));
      const sort = $("#sort").value;
      if (sort === "low") list.sort((a, b) => a.price - b.price);
      if (sort === "high") list.sort((a, b) => b.price - a.price);
      if (sort === "new") list.sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id);
      $("#count").textContent = `${list.length} item${list.length === 1 ? "" : "s"}`;
      $("#list").innerHTML = grid(list.slice(0, shownCount));
      $("#empty").hidden = !!list.length;
      $("#more")?.remove();
      if (list.length > shownCount) {
        $("#list").insertAdjacentHTML("afterend", '<p id="more" style="text-align:center"><button class="btn alt">Show more</button></p>');
        $("#more button").onclick = () => { shownCount += 24; draw(); };
      }
    };
    let shownCount = 24;
    $("#filters").oninput = () => { shownCount = 24; draw(); }; $("#filters").onsubmit = e => e.preventDefault(); draw();
  }

  // ---------- product ----------
  function product(d) {
    const p = d.products.find(x => x.slug === (param("p") || param("product")));
    if (!p) { $("#product").innerHTML = '<div class="box">This product is not available. <a class="link" href="shop.html">Browse all products</a></div>'; $("#related").innerHTML = ""; return; }
    const cat = d.categories.find(c => c.id === p.category_id);
    const image = new URL(p.image_url || "assets/thumb/botanical.webp", location.origin + "/").href;
    seo({ title: p.name, description: p.description || `Buy ${p.name} online from Bahcelia Studio. Cash on delivery.`, image, path: `product.html?p=${encodeURIComponent(p.slug)}`,
      data: { "@context": "https://schema.org", "@type": "Product", name: p.name, image, description: p.description || p.name, category: cat?.name,
        offers: { "@type": "Offer", price: p.price, priceCurrency: "PKR", availability: `https://schema.org/${p.stock_quantity ? "InStock" : "OutOfStock"}` } } });
    $("#product").innerHTML = `<p class="muted"><a href="index.html">Home</a> / ${cat ? `<a href="category.html?c=${encodeURIComponent(cat.slug)}">${esc(cat.name)}</a> / ` : ""}${esc(p.name)}</p>
      <div class="cols"><div class="shot">${off(p) ? `<span class="tag sale">${off(p)}% OFF</span>` : ""}<img class="pimg" src="${esc(p.image_url || "assets/thumb/botanical.webp")}" alt="${esc(p.name)}" width="480" height="480"></div>
      <div class="box"><h1>${esc(p.name)}</h1>${priceHtml(p)}${off(p) ? `<p><span class="pill sale">${off(p)}% OFF · You save ${money(p.compare_at_price - p.price)}</span></p>` : ""}
      <p class="${p.stock_quantity ? "muted" : "err"}">${p.stock_quantity ? `In stock: ${p.stock_quantity}` : "Out of stock"}</p><p>${esc(p.description)}</p>
      <label>Quantity<input id="qty" type="number" min="1" max="${Math.min(20, p.stock_quantity)}" value="1" inputmode="numeric" style="max-width:110px;display:block"></label>
      <p><button class="btn" id="addOne" ${p.stock_quantity ? "" : "disabled"}>Add to cart</button> <button class="btn hot" id="buy" ${p.stock_quantity ? "" : "disabled"}>Buy now</button></p>
      <p class="muted">Delivery depends on your city (from ${money(Math.min(Number(d.settings.shipping_fee), ...(d.settings.zones || []).map(z => Number(z.fee))))})${p.delivery_fee ? ` plus ${money(p.delivery_fee)} per piece for this item` : ""}.<br>${B.wa(d.settings) ? `<a class="btn alt sm" target="_blank" rel="noopener" href="${B.wa(d.settings, `Assalam o alaikum! I want to ask about ${p.name} (${location.href})`)}">Ask on WhatsApp</a> ` : ""}<button class="link" id="share" type="button">Share this product</button><br>Questions? <a class="link" href="mailto:${esc(d.settings.support_email)}?subject=${encodeURIComponent("About " + p.name)}">Email us</a></p></div></div>`;
    const qty = () => Math.max(1, Math.min(20, Math.floor(Number($("#qty").value)) || 1));
    $("#share").onclick = () => navigator.share ? navigator.share({ title: p.name, url: location.href }).catch(() => {}) : navigator.clipboard.writeText(location.href).then(() => toast("Link copied"));
    const seen = B.store.get("bahceliaSeen", []);
    B.store.set("bahceliaSeen", [p.id, ...seen.filter(id => id !== p.id)].slice(0, 8));
    const recent = seen.filter(id => id !== p.id).map(id => d.products.find(x => x.id === id)).filter(Boolean).slice(0, 5);
    $("#recent").innerHTML = recent.length ? `<div class="head"><h2>Recently viewed</h2></div><div class="grid">${grid(recent)}</div>` : "";
    $("#addOne").onclick = () => B.add(p.id, qty());
    $("#buy").onclick = () => { B.add(p.id, qty()); location.href = "cart.html"; };
    const related = d.products.filter(x => x.category_id === p.category_id && x.id !== p.id).slice(0, 5);
    $("#related").innerHTML = related.length ? `<div class="head"><h2>You may also like</h2></div><div class="grid">${grid(related)}</div>` : "";
  }

  function offers(d) {
    const list = d.products.filter(off).sort((a, b) => off(b) - off(a));
    $("#list").innerHTML = grid(list); $("#empty").hidden = !!list.length;
  }

  function wishlist(d) {
    const list = d.products.filter(p => B.wishes().includes(p.id));
    $("#list").innerHTML = grid(list); $("#empty").hidden = !!list.length;
  }

  // ---------- cart and checkout ----------
  let sending = false, placed = false;
  const cityFee = d => {
    const city = $("#city").value.trim().toLowerCase();
    const zone = (d.settings.zones || []).find(z => z.city.toLowerCase() === city);
    return Number(zone ? zone.fee : d.settings.shipping_fee) || 0;
  };
  function cart(d) {
    if (placed) return;
    const items = B.cart().map(i => ({ ...i, p: d.products.find(p => p.id === i.id) })).filter(i => i.p && i.p.stock_quantity > 0)
      .map(i => ({ ...i, quantity: Math.min(i.quantity, i.p.stock_quantity, 20) }));
    const save = list => { B.setCart(list.map(({ id, quantity }) => ({ id, quantity }))); cart(d); };
    if (items.length !== B.cart().length) B.setCart(items.map(({ id, quantity }) => ({ id, quantity })));
    const sub = items.reduce((t, i) => t + i.p.price * i.quantity, 0), extra = items.reduce((t, i) => t + (i.p.delivery_fee || 0) * i.quantity, 0), fee = cityFee(d) + extra;
    $("#cities").innerHTML = (d.settings.zones || []).map(z => `<option value="${esc(z.city)}"></option>`).join("");
    $("#city").oninput = () => cart(d);
    $("#lines").innerHTML = items.length ? items.map(i => `<div class="line"><img src="${esc(i.p.image_url)}" alt="" width="64" height="64"><div><a href="product.html?p=${encodeURIComponent(i.p.slug)}"><b>${esc(i.p.name)}</b></a><div class="muted">${money(i.p.price)}</div>
      <span class="qty"><button data-step="-1" data-id="${i.id}" aria-label="Less">−</button>${i.quantity}<button data-step="1" data-id="${i.id}" aria-label="More">+</button></span> <button class="link" data-step="0" data-id="${i.id}">Remove</button></div><b>${money(i.p.price * i.quantity)}</b></div>`).join("")
      : '<p>Your cart is empty. <a class="link" href="shop.html">Start shopping</a></p>';
    $("#totals").innerHTML = items.length ? `<div class="sum"><span>Subtotal</span><span>${money(sub)}</span></div><div class="sum"><span>Delivery${$("#city").value.trim() ? " to " + esc($("#city").value.trim()) : " (enter city)"}</span><span>${money(fee)}</span></div><div class="sum total"><span>Total</span><span>${money(sub + fee)}</span></div>` : "";
    $("#checkout").hidden = !items.length;
    $$("[data-step]").forEach(b => b.onclick = () => {
      const step = Number(b.dataset.step), id = Number(b.dataset.id);
      save(items.map(i => i.id !== id ? i : { ...i, quantity: step ? Math.min(i.p.stock_quantity, 20, i.quantity + step) : 0 }).filter(i => i.quantity > 0));
    });
  }

  async function checkout() {
    const me = await B.ready;
    $("#signin").hidden = !!me; $("#form").hidden = !me;
    if (!me) return;
    for (const [id, key] of [["name", "full_name"], ["phone", "phone"], ["address", "address"]]) { const saved = me.profile[key] || ""; if (id !== "name" || validName(saved)) $("#" + id).value ||= saved; }
    $("#form").onsubmit = async e => {
      e.preventDefault();
      if (sending) return;
      if (!validName($("#name").value.trim())) { $("#msg").className = "err"; $("#msg").textContent = "Name can contain only letters and spaces, up to 25 characters."; return; }
      sending = true; loader(true); $("#place").disabled = true; $("#msg").className = ""; $("#msg").textContent = "Placing your order…";
      try {
        const { data: id, error } = await sb.rpc("place_order", {
          p_name: $("#name").value.trim(), p_phone: $("#phone").value.replace(/[\s()-]/g, ""),
          p_address: $("#address").value.trim(), p_items: B.cart(), p_city: $("#city").value.trim()
        });
        if (error) throw error;
        placed = true; B.setCart([]);
        $("#lines").innerHTML = ""; $("#totals").innerHTML = ""; $("#form").hidden = true;
        $("#msg").innerHTML = `<b>Thank you! Your order is placed.</b><br>Order ID: ${esc(id)}<br>Pay cash when it arrives. <a class="link" href="account.html#orders">Track your order</a>`;
      } catch (error) {
        $("#msg").className = "err";
        $("#msg").textContent = /fetch|network/i.test(error.message) ? "No connection. Check “My orders” before trying again." : error.message;
      } finally { loader(false); sending = false; $("#place").disabled = false; }
    };
  }

  B.page({ home, shop: listing, category: listing, product, wishlist, cart, offers }[page]);
  if (page === "wishlist") addEventListener("wishchange", () => wishlist(B.data));
  if (page === "cart") checkout();
})();
