// Admin panel. Access is enforced by Supabase row level security, not by this file.
(() => {
  const { sb, $, $$, esc, money, toast, must } = B;
  const TABS = ["dashboard", "orders", "products", "categories", "inventory", "customers", "content", "settings"];
  const STATUS = ["pending", "processing", "shipped", "delivered", "cancelled", "returned"];
  const PAY = ["pending", "paid", "failed", "refunded"];
  const date = d => new Date(d).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" });
  const slugify = s => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item-" + Date.now();
  const options = (list, on) => list.map(v => `<option ${v === on ? "selected" : ""}>${v}</option>`).join("");
  const table = (head, rows) => rows.length ? `<div class="box scroll"><table><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr>${rows.join("")}</table></div>` : '<p class="box">Nothing here yet.</p>';
  const orderRows = () => sb.from("orders").select("*,order_items(product_name,quantity,unit_price,line_total)").order("created_at", { ascending: false }).limit(500);
  const productRows = () => sb.from("products").select("*").order("id", { ascending: false });
  const catRows = () => sb.from("categories").select("*").order("display_order");
  const view = () => $("#view");

  // Shrinks photos in the browser before upload so the shop stays fast.
  async function upload(file, width = 900) {
    if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
    const image = new Image(), url = URL.createObjectURL(file);
    image.src = url;
    await image.decode().catch(() => { throw new Error("This photo format is not supported. Use JPG or PNG."); });
    const scale = Math.min(1, width / image.width);
    const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(image.width * scale), height: Math.round(image.height * scale) });
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    const blobAs = type => new Promise(done => canvas.toBlob(done, type, .8));
    let blob = await blobAs("image/webp");
    if (blob.type !== "image/webp") blob = await blobAs("image/jpeg"); // older Safari
    const path = `${crypto.randomUUID()}.${blob.type.split("/")[1]}`;
    must(await sb.storage.from("product-images").upload(path, blob, { contentType: blob.type, cacheControl: "31536000" }));
    return sb.storage.from("product-images").getPublicUrl(path).data.publicUrl;
  }

  const priced = (original, percent) => percent > 0
    ? { price: Math.round(original * (1 - percent / 100)), compare_at_price: original }
    : { price: original, compare_at_price: null };

  function editor(title, fields, onSave) {
    const d = document.body.appendChild(document.createElement("dialog"));
    d.innerHTML = `<form class="form"><h2>${esc(title)}</h2>${fields}<p class="err" role="alert"></p><div><button class="btn">Save</button> <button type="button" class="btn alt" data-close>Cancel</button></div></form>`;
    d.addEventListener("close", () => d.remove());
    $("[data-close]", d).onclick = () => d.close();
    $("form", d).onsubmit = async e => {
      e.preventDefault();
      const button = $("button.btn", d); button.disabled = true; $(".err", d).textContent = "";
      try { await onSave(new FormData(e.target)); d.close(); localStorage.removeItem("bahceliaCatalog"); toast("Saved"); await show(); }
      catch (error) { $(".err", d).textContent = /duplicate key/.test(error.message) ? "That name or link already exists." : error.message; button.disabled = false; }
    };
    d.showModal();
  }
  const field = (label, name, value, extra = "") => `<label>${label}<input name="${name}" value="${esc(value)}" ${extra}></label>`;
  const check = (label, name, on) => `<label><input type="checkbox" name="${name}" ${on ? "checked" : ""}> ${label}</label>`;
  const photo = current => `${current ? `<img src="${esc(current)}" alt="" style="width:90px">` : ""}<label>Photo<input type="file" name="file" accept="image/*"></label>`;

  const pages = {
    async dashboard() {
      const [orders, products, people] = await Promise.all([orderRows().then(must), productRows().then(must), sb.from("profiles").select("id", { count: "exact", head: true }).eq("role", "customer")]);
      const good = orders.filter(o => !["cancelled", "returned"].includes(o.order_status));
      const low = products.filter(p => p.is_active && p.stock_quantity <= p.low_stock_threshold);
      view().innerHTML = `<div class="stats"><div class="box">Order value (excl. cancelled)<b>${money(good.reduce((t, o) => t + Number(o.total_amount), 0))}</b></div><div class="box">Cash received<b>${money(good.filter(o => o.payment_status === "paid").reduce((t, o) => t + Number(o.total_amount), 0))}</b></div><div class="box">Pending orders<b>${orders.filter(o => o.order_status === "pending").length}</b></div><div class="box">Customers<b>${people.count ?? 0}</b></div></div>
        <h2 style="margin:18px 0 10px">Low stock</h2>${table(["Product", "Stock"], low.map(p => `<tr><td>${esc(p.name)}</td><td class="err">${p.stock_quantity}</td></tr>`))}
        <h2 style="margin:18px 0 10px">Latest orders</h2>${table(["Date", "Customer", "Total", "Status"], orders.slice(0, 8).map(o => `<tr><td>${date(o.created_at)}</td><td>${esc(o.customer_name)}</td><td>${money(o.total_amount)}</td><td><span class="pill ${esc(o.order_status)}">${esc(o.order_status)}</span></td></tr>`))}`;
    },
    async orders() {
      const orders = must(await orderRows());
      view().innerHTML = `<div class="box tools"><input id="q" type="search" placeholder="Name, phone or order ID"><select id="f"><option value="">All statuses</option>${options(STATUS)}</select></div><div id="list"></div>`;
      const draw = () => {
        const q = $("#q").value.toLowerCase(), f = $("#f").value;
        $("#list").innerHTML = orders.filter(o => (!f || o.order_status === f) && `${o.customer_name} ${o.phone} ${o.id} ${o.email}`.toLowerCase().includes(q)).map(o => `<article class="box" data-order="${o.id}">
          <div class="head"><b>${esc(o.customer_name)} · ${money(o.total_amount)}</b><span class="pill ${esc(o.order_status)}">${esc(o.order_status)}</span></div>
          <div class="muted">${date(o.created_at)} · ID ${esc(o.id)}</div>
          <div><a class="link" href="tel:${esc(o.phone)}">${esc(o.phone)}</a> · <a class="link" href="mailto:${esc(o.email)}">${esc(o.email)}</a><br>${esc(o.shipping_address)}${o.city ? ", <b>" + esc(o.city) + "</b>" : ""}</div>
          <ul>${o.order_items.map(i => `<li>${esc(i.product_name)} × ${i.quantity} = ${money(i.line_total)}</li>`).join("")}<li>Delivery ${money(o.shipping_fee)}</li></ul>
          <div class="tools"><select data-s aria-label="Order status">${options(STATUS, o.order_status)}</select><select data-p aria-label="Payment">${options(PAY, o.payment_status)}</select><button class="btn sm" data-save>Update</button></div></article>`).join("") || '<p class="box">No orders found.</p>';
        $$("[data-save]").forEach(b => b.onclick = async () => {
          const card = b.closest("[data-order]"), status = $("[data-s]", card).value;
          if (status === "cancelled" && !confirm("Cancel this order and return its stock?")) return;
          b.disabled = true;
          const { error } = await sb.rpc("admin_set_order", { p_id: card.dataset.order, p_status: status, p_payment: $("[data-p]", card).value });
          if (error) { toast(error.message); b.disabled = false; return; }
          toast("Order updated"); show();
        });
      };
      $("#q").oninput = draw; $("#f").onchange = draw; draw();
    },
    async products() {
      const [list, cats] = await Promise.all([productRows().then(must), catRows().then(must)]);
      view().innerHTML = `<div class="box tools"><button class="btn" id="new">+ Add product</button><input id="q" type="search" placeholder="Search products"><button class="btn hot" id="bulk">Start / end a sale</button></div><div id="list"></div>`;
      const edit = (p = { name: "", price: "", stock_quantity: 0, low_stock_threshold: 5, is_active: true, description: "" }) => editor(p.id ? "Edit product" : "New product",
        field("Name", "name", p.name, "required maxlength=120") +
        `<label>Category<select name="category_id" required>${cats.map(c => `<option value="${c.id}" ${c.id === p.category_id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>` +
        `<div class="two">${field("Original price (Rs.)", "price", p.compare_at_price > p.price ? p.compare_at_price : p.price, "type=number min=0 step=1 required")}${field("Stock", "stock_quantity", p.stock_quantity, "type=number min=0 step=1 required")}</div>` +
        field("Sale discount % (0 = no sale)", "discount", B.off(p), "type=number min=0 max=90 step=1 required") +
        field("Extra delivery charge per piece (Rs.)", "delivery_fee", p.delivery_fee || 0, "type=number min=0 step=1 required") +
        field("Low stock alert at", "low_stock_threshold", p.low_stock_threshold, "type=number min=0 step=1 required") +
        `<label>Description<textarea name="description" rows="4" maxlength="2000">${esc(p.description)}</textarea></label>` + photo(p.image_url) +
        check("Visible in shop", "is_active", p.is_active) + check("Show in Featured", "is_featured", p.is_featured),
        async f => {
          const row = { name: f.get("name").trim(), category_id: Number(f.get("category_id")), ...priced(Number(f.get("price")), Number(f.get("discount"))), stock_quantity: Number(f.get("stock_quantity")), low_stock_threshold: Number(f.get("low_stock_threshold")), delivery_fee: Number(f.get("delivery_fee")), description: f.get("description").trim(), is_active: f.has("is_active"), is_featured: f.has("is_featured"), updated_at: new Date().toISOString() };
          if (f.get("file").size) row.image_url = await upload(f.get("file"));
          if (p.id) must(await sb.from("products").update(row).eq("id", p.id));
          else must(await sb.from("products").insert({ ...row, slug: slugify(row.name) }));
        });
      const draw = () => {
        const q = $("#q").value.toLowerCase();
        $("#list").innerHTML = table(["", "Name", "Price", "Stock", "Shop", ""], list.filter(p => p.name.toLowerCase().includes(q)).map(p => `<tr><td><img src="${esc(p.image_url)}" alt="" loading="lazy"></td><td>${esc(p.name)}</td><td>${money(p.price)}${B.off(p) ? ` <span class="pill sale">-${B.off(p)}%</span>` : ""}</td><td>${p.stock_quantity}</td><td>${p.is_active ? "Visible" : "Hidden"}</td><td><button class="btn sm alt" data-edit="${p.id}">Edit</button> <button class="link err" data-del="${p.id}">Delete</button></td></tr>`));
        $$("[data-edit]").forEach(b => b.onclick = () => edit(list.find(p => p.id == b.dataset.edit)));
        $$("[data-del]").forEach(b => b.onclick = async () => {
          if (!confirm("Delete this product permanently?")) return;
          const { error } = await sb.from("products").delete().eq("id", b.dataset.del);
          if (error) return toast("This product has order history. Edit it and untick “Visible in shop” instead.");
          toast("Deleted"); show();
        });
      };
      $("#bulk").onclick = () => editor("Sale on many products",
        `<label>Apply to<select name="cat"><option value="">All products</option>${cats.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></label>` +
        field("Discount % (0 ends the sale)", "discount", 10, "type=number min=0 max=90 step=1 required"),
        async f => {
          const chosen = list.filter(p => !f.get("cat") || p.category_id === Number(f.get("cat")));
          for (const p of chosen) {
            const original = Number(p.compare_at_price > p.price ? p.compare_at_price : p.price);
            must(await sb.from("products").update({ ...priced(original, Number(f.get("discount"))), updated_at: new Date().toISOString() }).eq("id", p.id));
          }
        });
      $("#new").onclick = () => cats.length ? edit() : toast("Add a category first.");
      $("#q").oninput = draw; draw();
    },
    async categories() {
      const list = must(await catRows());
      view().innerHTML = `<div class="box"><button class="btn" id="new">+ Add category</button></div>` + table(["", "Name", "Order", "Shop", ""], list.map(c => `<tr><td><img src="${esc(B.catImg(c))}" alt=""></td><td>${esc(c.name)}</td><td>${c.display_order}</td><td>${c.is_active ? "Visible" : "Hidden"}</td><td><button class="btn sm alt" data-edit="${c.id}">Edit</button> <button class="link err" data-del="${c.id}">Delete</button></td></tr>`));
      const edit = (c = { name: "", display_order: list.length + 1, is_active: true, description: "" }) => editor(c.id ? "Edit category" : "New category",
        field("Name", "name", c.name, "required maxlength=60") + field("Short description", "description", c.description, "maxlength=200") + field("Position in menu", "display_order", c.display_order, "type=number required") + photo(c.image_url) + check("Visible in shop", "is_active", c.is_active),
        async f => {
          const row = { name: f.get("name").trim(), description: f.get("description").trim(), display_order: Number(f.get("display_order")), is_active: f.has("is_active"), updated_at: new Date().toISOString() };
          if (f.get("file").size) row.image_url = await upload(f.get("file"), 600);
          if (c.id) must(await sb.from("categories").update(row).eq("id", c.id));
          else must(await sb.from("categories").insert({ ...row, slug: slugify(row.name) }));
        });
      $("#new").onclick = () => edit();
      $$("[data-edit]").forEach(b => b.onclick = () => edit(list.find(c => c.id == b.dataset.edit)));
      $$("[data-del]").forEach(b => b.onclick = async () => {
        if (!confirm("Delete this category?")) return;
        const { error } = await sb.from("categories").delete().eq("id", b.dataset.del);
        if (error) return toast("Move or delete its products first, or hide the category.");
        toast("Deleted"); show();
      });
    },
    async inventory() {
      const rows = must(await sb.from("inventory_movements").select("*").order("created_at", { ascending: false }).limit(200));
      view().innerHTML = '<p class="muted">Stock changes made by orders and cancellations. To restock, edit the product.</p>' + table(["Date", "Product", "Type", "Qty", "Stock"], rows.map(r => `<tr><td>${date(r.created_at)}</td><td>${esc(r.product_name)}</td><td>${esc(r.movement_type)}</td><td>${r.quantity}</td><td>${r.previous_stock} → ${r.new_stock}</td></tr>`));
    },
    async customers() {
      const rows = must(await sb.from("profiles").select("full_name,phone,address,role,created_at").order("created_at", { ascending: false }));
      view().innerHTML = table(["Name", "Phone", "Address", "Role", "Joined"], rows.map(r => `<tr><td>${esc(r.full_name)}</td><td>${esc(r.phone)}</td><td>${esc(r.address)}</td><td>${esc(r.role)}</td><td>${r.created_at ? date(r.created_at) : ""}</td></tr>`));
    },
    async content() {
      const row = must(await sb.from("site_content").select("content_value").eq("content_key", "store").maybeSingle());
      const s = { ...B.DEFAULTS, ...(row?.content_value || {}) };
      const labels = { tagline: "Tagline (footer and About)", about_intro: "About: who we are", about_meaning: "About: meaning of the name", about_story: "About: our story", gifts_intro: "Wedding gift packs text", gifts_decor: "Wedding décor text", perk1: "Home box 1 (Title | small text)", perk2: "Home box 2", perk3: "Home box 3", perk4: "Home box 4" };
      const sections = { perks: "Four info boxes", featured: "Featured products", latest: "New arrivals", rows: "Category rows" };
      view().innerHTML = `<form class="box form" id="content"><h2>Website text</h2>${Object.entries(labels).map(([k, label]) => `<label>${label}<textarea name="${k}" rows="${k.startsWith("perk") || k === "tagline" ? 1 : 3}" maxlength="800" required>${esc(B.text(s, k))}</textarea></label>`).join("")}
        <h2>Home page sections</h2>${Object.entries(sections).map(([k, label]) => check("Show " + label, "show_" + k, !(s.hide || []).includes(k))).join("")}
        <h2>Colours</h2><div class="two">${field("Main colour", "color_main", s.color_main, "type=color")}${field("Price and offer colour", "color_accent", s.color_accent, "type=color")}</div>
        <h2>Social media links</h2>${["instagram", "facebook", "tiktok"].map(k => field(k[0].toUpperCase() + k.slice(1), k, s[k], 'type=url placeholder="https://..."')).join("")}<button class="btn">Save website</button></form>`;
      $("#content").onsubmit = async e => {
        e.preventDefault();
        const f = new FormData(e.target), button = $("button", e.target); button.disabled = true;
        const value = { ...s, content: Object.fromEntries(Object.keys(labels).map(k => [k, f.get(k).trim()])), hide: Object.keys(sections).filter(k => !f.has("show_" + k)),
          color_main: f.get("color_main"), color_accent: f.get("color_accent"), instagram: f.get("instagram").trim(), facebook: f.get("facebook").trim(), tiktok: f.get("tiktok").trim() };
        const { error } = await sb.from("site_content").upsert({ content_key: "store", content_value: value, updated_at: new Date().toISOString() }, { onConflict: "content_key" });
        if (error) { toast(error.message); button.disabled = false; return; }
        localStorage.removeItem("bahceliaCatalog"); toast("Website updated"); show();
      };
    },
    async settings() {
      const row = must(await sb.from("site_content").select("content_value").eq("content_key", "store").maybeSingle());
      const s = { ...B.DEFAULTS, ...(row?.content_value || {}) };
      const banners = [0, 1, 2].map(i => s.banners?.[i] || {});
      view().innerHTML = `<form class="box form" id="settings"><h2>Store</h2>${field("Top strip message (empty = no strip)", "announcement", s.announcement, "maxlength=120") + field("WhatsApp number (empty = hide button)", "whatsapp", s.whatsapp, "type=tel maxlength=16")}<div class="two">${field("Support email", "support_email", s.support_email, "type=email required")}${field("Phone (optional)", "phone", s.phone, "type=tel")}</div>${field("Delivery fee for other cities (Rs.)", "shipping_fee", s.shipping_fee, "type=number min=0 step=1 required")}<label>City delivery charges (one per line: City = amount)<textarea name="zones" rows="6" placeholder="City name = amount">${esc((s.zones || []).map(z => z.city + " = " + z.fee).join("\n"))}</textarea></label><p class="muted">A product can also have its own extra charge (Products, Edit).</p>
        <h2>Home banners</h2><p class="muted">Leave all empty to keep the default banners.</p>${banners.map((b, i) => `<fieldset class="form"><legend>Banner ${i + 1}</legend>${field("Title", "title" + i, b.title || "", "maxlength=60")}${field("Text", "text" + i, b.text || "", "maxlength=120")}<label>Opens<input name="link${i}" value="${esc(b.link || "shop.html")}" placeholder="category.html?c=pots"></label>${b.image ? `<img src="${esc(b.image)}" alt="" style="width:160px">` : ""}<label>Photo (wide)<input type="file" name="file${i}" accept="image/*"></label></fieldset>`).join("")}<button class="btn">Save settings</button></form>`;
      $("#settings").onsubmit = async e => {
        e.preventDefault();
        const f = new FormData(e.target), button = $("button", e.target); button.disabled = true;
        try {
          const zones = f.get("zones").split("\n").map(line => line.trim()).filter(Boolean).map(line => {
            const match = line.match(/^(.{2,40}?)\s*=\s*(\d{1,6})$/);
            if (!match) throw new Error(`Write city lines as “City = amount”. Check: ${line}`);
            return { city: match[1].trim(), fee: Number(match[2]) };
          });
          const next = [];
          for (let i = 0; i < 3; i++) {
            const file = f.get("file" + i), image = file.size ? await upload(file, 1400) : banners[i].image, title = f.get("title" + i).trim();
            if (title && !image) throw new Error(`Banner ${i + 1} needs a photo.`);
            if (image && title) next.push({ image, title, text: f.get("text" + i).trim(), link: f.get("link" + i).trim(), button: "Shop now" });
          }
          const value = { ...s, zones, whatsapp: f.get("whatsapp").trim(), announcement: f.get("announcement").trim(), support_email: f.get("support_email").trim(), phone: f.get("phone").trim(), shipping_fee: Math.max(0, Number(f.get("shipping_fee"))), banners: next };
          must(await sb.from("site_content").upsert({ content_key: "store", content_value: value, updated_at: new Date().toISOString() }, { onConflict: "content_key" }));
          localStorage.removeItem("bahceliaCatalog"); toast("Settings saved"); show();
        } catch (error) { toast(error.message); button.disabled = false; }
      };
    }
  };

  async function show() {
    const tab = TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "dashboard";
    $$(".tabs a").forEach(a => a.classList.toggle("on", a.hash === "#" + tab));
    view().innerHTML = "Loading…";
    try { await pages[tab](); }
    catch (error) { console.error(error); view().innerHTML = `<div class="box err">Could not load: ${esc(error.message)} <button class="btn sm" onclick="location.reload()">Retry</button></div>`; }
  }

  B.page();
  B.ready.then(me => {
    loader(false);
    if (!me) return location.replace("login.html?next=admin");
    if (!me.admin) { $("#admin").innerHTML = '<div class="box"><h1>Admins only</h1><p>This account does not have admin access.</p><a class="btn" href="index.html">Go to shop</a></div>'; return; }
    $("#admin").innerHTML = `<div class="box userbar"><div><h1 style="margin:0">Admin panel</h1><span class="muted">${esc(me.user.email)}</span></div><a class="btn alt" href="index.html">View shop</a><button class="btn hot" data-logout>Logout</button></div>
      <nav class="tabs">${TABS.map(t => `<a href="#${t}">${t[0].toUpperCase() + t.slice(1)}</a>`).join("")}</nav><div id="view"></div>`;
    addEventListener("hashchange", show); show();
  });
})();
