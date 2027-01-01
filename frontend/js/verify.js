// Six-box email code page for new accounts and password resets.
document.addEventListener("DOMContentLoaded", () => {
  const sb = window.bahceliaSupabase, KEY = "bahceliaOtp", LIFE = 300, WAIT = 60;
  const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } };
  let pending = read();
  if (!sb || !pending?.email) return location.replace("login.html");

  const $ = id => document.getElementById(id);
  const boxes = [...document.querySelectorAll(".boxes input")], row = document.querySelector(".boxes");
  const msg = (text, ok) => { $("msg").textContent = text; $("msg").className = ok ? "msg ok" : "msg"; };
  const code = () => boxes.map(b => b.value).join("");
  const left = () => Math.ceil(LIFE - (Date.now() - pending.sent) / 1000);
  let busy = false;

  $("to").textContent = pending.email;
  if (pending.type === "recovery") { $("heading").textContent = "Reset your password"; $("verify").textContent = "Verify code"; }
  else $("verify").textContent = "Verify and create account";

  function fill(start, text) {
    const digits = text.replace(/\D/g, "").slice(0, 6 - start).split("");
    digits.forEach((d, i) => boxes[start + i].value = d);
    boxes.forEach(b => b.classList.toggle("filled", !!b.value));
    row.classList.remove("bad");
    if (digits.length) boxes[Math.min(5, start + digits.length)].focus();
    if (code().length === 6) submit();
  }
  boxes.forEach((box, i) => {
    box.addEventListener("input", () => {
      const text = box.value.replace(/\D/g, "");
      box.value = "";
      if (text) fill(i, text); else box.classList.remove("filled");
    });
    box.addEventListener("focus", () => box.select());
    box.addEventListener("paste", e => { e.preventDefault(); fill(0, e.clipboardData.getData("text")); });
    box.addEventListener("keydown", e => {
      if (e.key === "Backspace" && !box.value && i) { boxes[i - 1].value = ""; boxes[i - 1].classList.remove("filled"); boxes[i - 1].focus(); e.preventDefault(); }
      if (e.key === "ArrowLeft" && i) boxes[i - 1].focus();
      if (e.key === "ArrowRight" && i < 5) boxes[i + 1].focus();
    });
  });

  function tick() {
    const seconds = left(), cooldown = WAIT - (LIFE - seconds);
    $("timer").textContent = seconds > 0 ? `Code expires in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}` : "This code has expired. Please resend.";
    $("timer").classList.toggle("out", seconds <= 0);
    $("verify").disabled = busy || seconds <= 0;
    $("resend").disabled = busy || cooldown > 0;
    $("resend").textContent = cooldown > 0 ? `Resend code (${cooldown}s)` : "Resend code";
    $("restart").hidden = seconds > 0;
  }
  setInterval(tick, 1000); tick();

  async function submit() {
    if (busy || left() <= 0) return;
    const token = code();
    if (token.length !== 6) return msg("Enter all 6 digits.");
    busy = true; tick(); loader(true); msg("");
    const { data, error } = await sb.auth.verifyOtp({ email: pending.email, token, type: pending.type });
    if (error || !data.session) {
      busy = false; loader(false); tick();
      row.classList.remove("bad"); void row.offsetWidth; row.classList.add("bad");
      boxes.forEach(b => { b.value = ""; b.classList.remove("filled"); });
      boxes[0].focus();
      return msg(/expired|invalid/i.test(error?.message || "") ? "Wrong or expired code. Check your latest email." : error?.message || "Could not verify. Please try again.");
    }
    sessionStorage.removeItem(KEY);
    if (pending.type === "recovery") { sessionStorage.setItem("bahceliaRecovery", "1"); return location.replace("reset-password.html"); }
    msg("Your account is verified! Taking you to the shop…", true);
    setTimeout(() => location.replace("index.html"), 900);
  }
  $("otp").addEventListener("submit", e => { e.preventDefault(); submit(); });

  $("resend").addEventListener("click", async () => {
    busy = true; tick(); loader(true);
    const { error } = pending.type === "recovery"
      ? await sb.auth.resetPasswordForEmail(pending.email, { redirectTo: new URL("reset-password.html", location.href).href })
      : await sb.auth.resend({ type: "signup", email: pending.email });
    busy = false; loader(false);
    if (error) { tick(); return msg(error.message); }
    pending.sent = Date.now();
    sessionStorage.setItem(KEY, JSON.stringify(pending));
    tick(); msg("A new code has been sent.", true); boxes[0].focus();
  });
  $("restart").addEventListener("click", () => {
    sessionStorage.removeItem(KEY);
    location.replace(pending.type === "recovery" ? "reset-password.html" : "register.html");
  });
  boxes[0].focus();
});
