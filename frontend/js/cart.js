(() => {
  const $ = id => document.getElementById(id);
  const KEY = "bahceliaCart", SHIPPING = 250; // keep equal to SHIPPING_FEE in app.py
  const money = n => "Rs. " + n.toLocaleString("en-PK");
  const read = () => { try { const c = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(c) ? c : []; } catch { return []; } };
  const save = cart => { localStorage.setItem(KEY, JSON.stringify(cart)); draw(); };
  let user = null, sending = false;

  function change(index, step) {
    const cart = read();
    cart[index].quantity = Math.min(20, cart[index].quantity + step);
    if (step === 0 || cart[index].quantity < 1) cart.splice(index, 1);
    save(cart);
  }

  function draw() {
    const cart = read();
    $("lines").replaceChildren(...cart.map((item, i) => {
      const row = document.createElement("div"), text = document.createElement("span");
      row.className = "line";
      text.textContent = `${item.name} (${money(item.price)}) × ${item.quantity}`;
      row.append(text, ...[["−", -1], ["+", 1], ["Remove", 0]].map(([label, step]) => {
        const b = document.createElement("button");
        b.type = "button"; b.textContent = label; b.onclick = () => change(i, step);
        return b;
      }));
      return row;
    }));
    const subtotal = cart.reduce((n, i) => n + i.price * i.quantity, 0);
    $("totals").textContent = cart.length
      ? `Subtotal ${money(subtotal)} + delivery ${money(SHIPPING)} = ${money(subtotal + SHIPPING)}`
      : "Your cart is empty.";
    $("checkout").hidden = !cart.length && !$("msg").textContent;
    $("form").hidden = !cart.length || !user;
  }

  $("form").onsubmit = async event => {
    event.preventDefault();
    if (sending) return;
    sending = true; $("place").disabled = true; $("msg").textContent = "Placing your order…";
    try {
      const { data } = await window.bahceliaSupabase.auth.getSession();
      const response = await fetch(`${window.BAHCELIA_API.baseURL}/api/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token || ""}` },
        body: JSON.stringify({
          name: $("name").value.trim(), address: $("address").value.trim(),
          phone: $("phone").value.replace(/[\s-]/g, ""), items: read()
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message);
      $("msg").textContent = `Order placed. Your order ID is ${result.order_id}. Pay cash when it arrives.`;
      save([]);
    } catch (error) {
      $("msg").textContent = error.message || "Could not place your order.";
    } finally {
      sending = false; $("place").disabled = false;
    }
  };

  draw();
  window.BAHCELIA_AUTH?.getCurrentUser().then(async found => {
    user = found;
    $("login").hidden = !!user;
    draw();
    if (!user) return;
    const profile = await window.BAHCELIA_AUTH.getUserProfile(user.id);
    for (const [field, key] of [["name", "full_name"], ["phone", "phone"], ["address", "address"]])
      $(field).value ||= profile?.[key] || "";
  });
})();
