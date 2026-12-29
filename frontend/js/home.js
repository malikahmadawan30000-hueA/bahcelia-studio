(() => {
  const $ = id => document.getElementById(id);
  const all = s => [...document.querySelectorAll(s)];
  const KEY = "bahceliaCart"; // same key as product.js

  // Side panels (hamburger menu and cart)
  const close = () => {
    all(".panel").forEach(p => p.classList.remove("open"));
    $("shade").hidden = true;
    $("menuBtn").setAttribute("aria-expanded", "false");
  };
  const open = id => { close(); $(id).classList.add("open"); $("shade").hidden = false; };
  $("menuBtn").onclick = () => { open("menu"); $("menuBtn").setAttribute("aria-expanded", "true"); };
  $("cartBtn").onclick = () => open("cart");
  $("shade").onclick = close;
  all(".close, .panel a").forEach(el => el.addEventListener("click", close));
  addEventListener("keydown", e => e.key === "Escape" && close());

  // Search and category view (#c-pots opens the Pots category)
  function filter(scroll) {
    const q = $("q").value.trim().toLowerCase(), cat = $("filter").value;
    let found = 0;
    all(".card").forEach(card => {
      card.hidden = !(card.querySelector("h3").textContent.toLowerCase().includes(q) && (!cat || card.dataset.cat === cat));
      if (!card.hidden) found++;
    });
    $("none").hidden = found > 0;
    const name = cat ? $("filter").selectedOptions[0].text : "All products";
    $("shopTitle").textContent = q ? `${name}: ${found} results` : name;
    if (scroll) $("shop").scrollIntoView();
  }
  function route() {
    const cat = location.hash.startsWith("#c-") ? location.hash.slice(3) : "";
    const was = document.body.classList.contains("catview");
    $("filter").value = cat;
    document.body.classList.toggle("catview", !!cat);
    filter(false);
    if (cat) scrollTo({ top: 0, behavior: "instant" });
    else if (was) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }
  const go = cat => { location.hash = cat ? "c-" + cat : "shop"; };
  addEventListener("hashchange", route);
  $("search").onsubmit = e => { e.preventDefault(); filter(true); };
  $("q").oninput = () => filter(false);
  $("filter").onchange = () => { go($("filter").value); };
  all(".cat").forEach(b => b.onclick = () => { $("q").value = ""; go(b.dataset.cat); });
  $("reset").onclick = () => { $("q").value = ""; go(""); filter(false); };

  // Cart
  const read = () => { try { const c = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(c) ? c : []; } catch { return []; } };
  function draw() {
    const cart = read();
    $("cartCount").textContent = cart.reduce((n, i) => n + Number(i.quantity || 0), 0);
    $("items").replaceChildren(...cart.map((item, index) => {
      const row = document.createElement("p"), remove = document.createElement("button");
      row.textContent = `${item.name} × ${item.quantity}: Rs. ${(item.price * item.quantity).toLocaleString("en-PK")} `;
      remove.textContent = "Remove";
      remove.onclick = () => { const c = read(); c.splice(index, 1); save(c); };
      row.append(remove);
      return row;
    }));
    if (!cart.length) $("items").textContent = "Your cart is empty.";
  }
  function save(cart) { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) { console.error(e); } draw(); }
  all(".add").forEach(b => b.onclick = () => {
    const cart = read(), found = cart.find(i => i.name === b.dataset.name);
    if (found) found.quantity++;
    else cart.push({ name: b.dataset.name, price: Number(b.dataset.price), quantity: 1 });
    save(cart); open("cart");
  });

  // Banner slider
  let now = 0;
  const show = n => { now = (n + 3) % 3; $("track").style.transform = `translateX(-${now * 100}%)`; all(".slide").forEach((s, i) => s.inert = i !== now); };
  $("prev").onclick = () => show(now - 1);
  $("next").onclick = () => show(now + 1);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setInterval(() => show(now + 1), 6000);

  $("currentYear").textContent = new Date().getFullYear();
  show(0); draw(); route();
})();
