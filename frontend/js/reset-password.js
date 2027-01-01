// Step 1: send a code to a registered email. Step 2 (after the code): set the new password.
const recoveryLink = location.hash.includes("type=recovery");
document.addEventListener("DOMContentLoaded", async () => {
  const sb = window.bahceliaSupabase, $ = id => document.getElementById(id);
  if (!sb) return;
  const say = (id, text, ok) => { $(id).textContent = text; $(id).className = ok ? "msg ok" : "msg"; };
  const showChange = () => { $("ask").hidden = true; $("change").hidden = false; };

  sb.auth.onAuthStateChange(event => { if (event === "PASSWORD_RECOVERY") showChange(); });
  const { data } = await sb.auth.getSession();
  if (data.session && (recoveryLink || sessionStorage.getItem("bahceliaRecovery"))) showChange();
  $("email").value = new URLSearchParams(location.search).get("email") || "";

  $("ask").addEventListener("submit", async e => {
    e.preventDefault();
    const email = $("email").value.trim().toLowerCase(), button = e.target.querySelector("button");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return say("askMsg", "Please enter a valid email address.");
    button.disabled = true; loader(true); say("askMsg", "");
    try {
      const check = await sb.rpc("account_exists", { p_email: email, p_phone: "" });
      if (!check.error && !check.data.email) return say("askMsg", "This email is not registered.");
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: new URL("reset-password.html", location.href).href });
      if (error) return say("askMsg", error.message);
      sessionStorage.setItem("bahceliaOtp", JSON.stringify({ email, type: "recovery", sent: Date.now() }));
      location.href = "verify.html";
    } finally { button.disabled = false; loader(false); }
  });

  $("showPass").addEventListener("change", e => ["newPassword", "confirm"].forEach(id => $(id).type = e.target.checked ? "text" : "password"));

  $("change").addEventListener("submit", async e => {
    e.preventDefault();
    const password = $("newPassword").value, button = e.target.querySelector("button");
    if (password.length < 8 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password))
      return say("changeMsg", "Use 8+ characters with a capital letter, a small letter, a number and a symbol.");
    if (password !== $("confirm").value) return say("changeMsg", "Passwords do not match.");
    button.disabled = true; loader(true); say("changeMsg", "");
    const { error } = await sb.auth.updateUser({ password });
    loader(false);
    if (error) { button.disabled = false; return say("changeMsg", error.message); }
    sessionStorage.removeItem("bahceliaRecovery");
    await sb.auth.signOut();
    say("changeMsg", "Password updated. Please sign in with your new password.", true);
    setTimeout(() => location.replace("login.html"), 1500);
  });
});
