// Logo loader and name rule, shared by every page.
window.loader = on => document.getElementById("loader")?.classList.toggle("off", !on);
addEventListener("input", e => {
  if (!e.target.matches("[data-fullname]")) return;
  const clean = e.target.value.replace(/[^A-Za-z ]/g, "").replace(/ {2,}/g, " ").replace(/^ /, "").slice(0, 25);
  if (clean !== e.target.value) e.target.value = clean;
}, true);
window.validName = v => v.length >= 2 && v.length <= 25 && /^[A-Za-z]+( [A-Za-z]+)*$/.test(v);
addEventListener("pageshow", e => e.persisted && loader(false));
