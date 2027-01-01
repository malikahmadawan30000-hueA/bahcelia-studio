(() => {
  const { sb, $, $$, esc, money, toast, must } = B;
  const FLOW = ["pending", "processing", "shipped", "delivered"];
  let orders = [];

  const reviewLink = id => { const p = B.data?.products.find(x => x.id === id); return p ? ` · <a class="link" href="product.html?p=${encodeURIComponent(p.slug)}#reviews">Rate it</a>` : ""; };
  const orderHtml = o => `<article class="box"><div class="head"><div><b>Order ${esc(o.id.slice(0, 8))}</b><div class="muted">${new Date(o.created_at).toLocaleString("en-PK")}</div></div><span class="pill ${esc(o.order_status)}">${esc(o.order_status)}</span></div>
    ${FLOW.includes(o.order_status) ? `<div class="steps">${FLOW.map((s, i) => `<div class="${i <= FLOW.indexOf(o.order_status) ? "done" : ""}">${s}</div>`).join("")}</div>` : ""}
    ${o.order_items.map(i => `<div class="sum"><span>${esc(i.product_name)} × ${i.quantity}${o.order_status === "delivered" ? reviewLink(i.product_id) : ""}</span><span>${money(i.line_total)}</span></div>`).join("")}
    <div class="sum"><span>Delivery</span><span>${money(o.shipping_fee)}</span></div><div class="sum total"><span>Total</span><span>${money(o.total_amount)}</span></div>
    <p class="muted">${esc(o.shipping_address)}${o.city ? ", " + esc(o.city) : ""}<br>Full order ID: ${esc(o.id)}</p><button class="btn sm" data-again="${esc(o.id)}">Order again</button> ${o.order_status === "pending" ? `<button class="btn sm alt" data-cancel="${esc(o.id)}">Cancel order</button>` : ""} <a class="link" data-support="${esc(o.id)}" href="#">Get help with this order</a></article>`;

  function render() {
    const me = B.me, tab = location.hash.slice(1) || "overview", p = me.profile;
    const tabs = [["overview", "Overview"], ["orders", "Orders and tracking"], ["profile", "Profile"]];
    const active = orders.filter(o => ["pending", "processing", "shipped"].includes(o.order_status));
    const body = tab === "orders"
      ? `<input id="find" type="search" placeholder="Search by order ID or product" aria-label="Search orders"><div id="orders" style="margin-top:12px"></div>`
      : tab === "profile"
        ? `<form class="box form" id="profile"><h2>My details</h2><label>Change photo<input type="file" id="photo" accept="image/jpeg,image/png,image/webp"></label><label>Full name<input name="full_name" data-fullname required minlength="2" maxlength="25" value="${esc(p.full_name)}"></label><label>Email<input readonly value="${esc(me.user.email)}"></label><label>Mobile<input name="phone" type="tel" maxlength="16" value="${esc(p.phone)}"></label><label>Address<textarea name="address" rows="3" maxlength="250">${esc(p.address)}</textarea></label><button class="btn">Save changes</button></form><form class="box form" id="password"><h2>Change password</h2><label>New password<input type="password" name="password" minlength="8" maxlength="72" autocomplete="new-password" required placeholder="8 or more characters"></label><label>Confirm password<input type="password" name="confirm" autocomplete="new-password" required placeholder="Enter it again"></label><button class="btn alt">Change password</button></form>`
        : `<div class="stats">${[["📦", "Total orders", orders.length], ["🚚", "On the way", active.length], ["✅", "Delivered", orders.filter(o => o.order_status === "delivered").length], ["♡", "Wishlist", B.wishes().length]].map(([icon, label, n], i) => `<div class="box stat rise" style="--i:${i}"><span>${icon}</span><b data-count="${n}">${n}</b>${label}</div>`).join("")}</div>
          <div class="quick">${[["shop.html", "🪴", "Shop plants"], ["offers.html", "🏷️", "Sale"], ["wishlist.html", "💚", "Wishlist"], [B.wa() || "contact.html", "💬", "Chat with us"]].map(([href, icon, label], i) => `<a class="box rise" style="--i:${i + 4}" href="${esc(href)}"><span>${icon}</span>${label}</a>`).join("")}</div>
          <h2 style="margin:18px 0 10px">Recent orders</h2>${orders.slice(0, 3).map(orderHtml).join("") || '<div class="box empty rise"><span class="sprout">🌱</span><p>No orders yet. Your garden starts with one plant.</p><a class="btn" href="shop.html">Start shopping</a></div>'}`;
    const hour = new Date().getHours(), hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
    $("#account").innerHTML = `<div class="welcome"><i>🌿</i><i>🍃</i><i>🌱</i><span class="avatar">${p.avatar_url ? `<img src="${esc(p.avatar_url)}" alt="">` : esc((p.full_name || me.user.email)[0].toUpperCase())}</span><div><small>${hello},</small><h1>${esc(p.full_name || "Customer")}</h1><span>${esc(me.user.email)}</span></div>
      <p>${me.admin ? '<a class="btn alt" href="admin.html">Admin panel</a> ' : ""}<button class="btn hot" data-logout>Logout</button></p></div>
      <nav class="tabs">${tabs.map(([k, n]) => `<a href="#${k}" class="${k === tab ? "on" : ""}">${n}</a>`).join("")}</nav>${body}`;

    if ($("#orders")) {
      const draw = () => {
        const q = $("#find").value.trim().toLowerCase();
        $("#orders").innerHTML = orders.filter(o => !q || `${o.id} ${o.order_items.map(i => i.product_name).join(" ")}`.toLowerCase().includes(q)).map(orderHtml).join("") || '<p class="box">No orders found.</p>';
      };
      $("#find").oninput = draw; draw();
    }
    $("#profile")?.addEventListener("submit", async e => {
      e.preventDefault();
      const values = Object.fromEntries(new FormData(e.target));
      values.full_name = values.full_name.trim();
      if (!validName(values.full_name)) return toast("Name can contain only letters and spaces, up to 25 characters.");
      const button = $("button", e.target); button.disabled = true;
      const { error } = await sb.from("profiles").update(values).eq("id", me.user.id);
      button.disabled = false;
      if (error) return toast("Could not save: " + error.message);
      Object.assign(me.profile, values); toast("Profile saved"); render();
    });
    $("#password")?.addEventListener("submit", async e => {
      e.preventDefault();
      const form = e.target, { password, confirm } = Object.fromEntries(new FormData(form));
      if (password.length < 8) return toast("Password must be at least 8 characters.");
      if (password !== confirm) return toast("Passwords do not match.");
      const { error } = await sb.auth.updateUser({ password });
      if (error) return toast(error.message);
      form.reset(); toast("Password changed");
    });
    $("#photo")?.addEventListener("change", async e => {
      const file = e.target.files[0];
      if (!file) return;
      if (me.admin) return toast("Photo upload is for customer accounts.");
      if (file.size > 5 * 1024 * 1024) return toast("Choose an image under 5 MB.");
      try {
        const path = `${me.user.id}/avatar-${Date.now()}.${file.type.split("/")[1]}`;
        must(await sb.storage.from("avatars").upload(path, file, { contentType: file.type }));
        const url = sb.storage.from("avatars").getPublicUrl(path).data.publicUrl;
        must(await sb.from("profiles").update({ avatar_url: url }).eq("id", me.user.id));
        me.profile.avatar_url = url; toast("Photo updated"); render();
      } catch (error) { toast("Upload failed: " + error.message); }
    });
  }

  addEventListener("click", async e => {
    const cancel = e.target.closest("[data-cancel]");
    if (cancel) {
      if (!confirm("Cancel this order?")) return;
      cancel.disabled = true;
      const { error } = await sb.rpc("cancel_my_order", { p_id: cancel.dataset.cancel });
      if (error) { toast(error.message); cancel.disabled = false; return; }
      orders.find(o => o.id === cancel.dataset.cancel).order_status = "cancelled";
      localStorage.removeItem("bahceliaCatalog"); toast("Order cancelled"); render();
      return;
    }
    const again = e.target.closest("[data-again]");
    if (again) {
      const order = orders.find(o => o.id === again.dataset.again);
      const items = order.order_items.filter(i => B.data?.products.some(p => p.id === i.product_id && p.stock_quantity > 0));
      if (!items.length) return toast("These items are not available right now.");
      items.forEach(i => B.add(i.product_id, i.quantity));
      location.href = "cart.html";
      return;
    }
    const a = e.target.closest("[data-support]");
    if (!a) return;
    e.preventDefault();
    location.href = `mailto:${B.data?.settings.support_email || B.DEFAULTS.support_email}?subject=${encodeURIComponent("Order " + a.dataset.support)}`;
  });

  B.page();
  loader(true);
  B.ready.then(async me => {
    if (!me) return location.replace("login.html?next=account");
    try {
      orders = must(await sb.from("orders").select("id,created_at,order_status,shipping_fee,total_amount,shipping_address,city,order_items(product_id,product_name,quantity,line_total)").eq("user_id", me.user.id).order("created_at", { ascending: false }));
    } catch (error) { console.error(error); toast("Could not load your orders."); }
    render(); loader(false); addEventListener("hashchange", render);
  });
})();
