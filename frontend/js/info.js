B.page(d => {
  const s = d.settings;
  B.$$("[data-text]").forEach(el => el.textContent = B.text(s, el.dataset.text));
  B.$$("[data-phone]").forEach(a => { a.textContent = s.phone; a.href = "tel:" + s.phone.replace(/[^+\d]/g, ""); a.hidden = !s.phone; });
  B.$$("[data-wa]").forEach(a => { a.href = B.wa(s) || "#"; a.hidden = !B.wa(s); });
  if (B.$("#giftList")) {
    const cat = d.categories.find(c => c.slug === "wedding");
    const list = d.products.filter(p => p.category_id === cat?.id);
    B.$("#giftList").innerHTML = list.map(B.card).join("");
    B.$("#giftNone").hidden = !!list.length;
  }
  const email = d.settings.support_email;
  B.$$("[data-mail]").forEach(a => { a.href = "mailto:" + email; a.textContent = email; });
});
B.$("#contact")?.addEventListener("submit", e => {
  e.preventDefault();
  const f = new FormData(e.target), email = B.data?.settings.support_email || B.DEFAULTS.support_email;
  const body = `${f.get("message")}\n\nName: ${f.get("name")}${f.get("order") ? "\nOrder ID: " + f.get("order") : ""}`;
  location.href = `mailto:${email}?subject=${encodeURIComponent("Bahcelia enquiry")}&body=${encodeURIComponent(body)}`;
});
B.$("#copy")?.addEventListener("click", () => navigator.clipboard.writeText(B.data?.settings.support_email || B.DEFAULTS.support_email).then(() => B.toast("Email address copied")));
B.$("#gift")?.addEventListener("submit", e => {
  e.preventDefault();
  const f = new FormData(e.target), s = B.data?.settings || B.DEFAULTS;
  const message = `Assalam o alaikum! Custom order request.\nName: ${f.get("name")}\nType: ${f.get("type")}\nQuantity: ${f.get("qty")}\nEvent date: ${f.get("date") || "not decided"}\nDetails: ${f.get("note") || "-"}`;
  const link = B.wa(s, message);
  if (link) location.href = link;
  else location.href = `mailto:${s.support_email}?subject=Custom%20order&body=${encodeURIComponent(message)}`;
});
