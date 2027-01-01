// Logo loader and name rule, shared by every page.
window.loader = on => document.getElementById("loader")?.classList.toggle("off", !on);
addEventListener("input", e => {
  if (!e.target.matches("[data-fullname]")) return;
  const clean = e.target.value.replace(/[^A-Za-z ]/g, "").replace(/ {2,}/g, " ").replace(/^ /, "").slice(0, 25);
  if (clean !== e.target.value) e.target.value = clean;
}, true);
window.validName = v => v.length >= 2 && v.length <= 25 && /^[A-Za-z]+( [A-Za-z]+)*$/.test(v);
addEventListener("pageshow", e => e.persisted && loader(false));

// Photos changed from the admin panel (logo and page pictures).
window.applyImages = images => {
  let set = images;
  if (!set) try { set = JSON.parse(localStorage.getItem("bahceliaImages")); } catch {}
  const ok = url => typeof url === "string" && /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/[\w\/.-]+$/.test(url);
  document.querySelectorAll('img[src="assets/logo.webp"], img[data-logo]').forEach(img => {
    if (!ok(set?.logo)) return;
    img.dataset.logo = ""; img.src = set.logo; img.style.objectFit = "contain";
  });
  document.querySelectorAll("[data-img]").forEach(el => {
    const url = set?.[el.dataset.img];
    if (!ok(url)) return;
    if (el.tagName === "IMG") el.src = url;
    else el.style.backgroundImage = `linear-gradient(to top, rgba(15,42,30,.88), rgba(15,42,30,.12)), url("${url}")`;
  });
};
addEventListener("DOMContentLoaded", async () => {
  applyImages();
  // Sign-in pages do not load the shop script, so they fetch the photos themselves.
  if (window.B || !window.bahceliaSupabase) return;
  const { data } = await window.bahceliaSupabase.from("site_content").select("content_value").eq("content_key", "store").maybeSingle();
  if (!data) return;
  const images = data.content_value.images || {};
  try { localStorage.setItem("bahceliaImages", JSON.stringify(images)); } catch {}
  applyImages(images);
});
