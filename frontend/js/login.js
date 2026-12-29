
document.addEventListener("DOMContentLoaded", () => {

    const sb = window.bahceliaSupabase;

    const form = document.getElementById("loginForm");
    const email = document.getElementById("loginEmail");
    const password = document.getElementById("loginPassword");

    const emailError = document.getElementById("emailError");
    const passwordError = document.getElementById("passwordError");

    const status = document.getElementById("loginStatus");

    const loginButton = document.getElementById("loginButton");
    const loginButtonText = document.getElementById("loginButtonText");

    const togglePassword = document.getElementById("togglePassword");

    if (!sb || !form || !email || !password) {
        console.error("Supabase or login form unavailable.");
        return;
    }

    let isLoading = false;

    // Show status message
    function showStatus(message, type = "error") {
        status.textContent = message;
        status.className = `form-status ${type}`;
        status.hidden = false;
    }

    // Clear status message
    function clearStatus() {
        status.textContent = "";
        status.hidden = true;
    }

    // Clear individual errors
    function clearErrors() {
        emailError.textContent = "";
        passwordError.textContent = "";

        email.classList.remove("invalid");
        password.classList.remove("invalid");
    }

    // Validate email
    function validateEmail() {

        const value = email.value.trim().toLowerCase();

        const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!value || value.length > 254 || !pattern.test(value)) {

            email.classList.add("invalid");
            emailError.textContent = "Please enter a valid email address.";

            return false;
        }

        email.classList.remove("invalid");
        emailError.textContent = "";

        return true;
    }

    // Validate password
    function validatePassword() {

        const value = password.value;

        if (!value) {

            password.classList.add("invalid");
            passwordError.textContent = "Please enter your password.";

            return false;
        }

        password.classList.remove("invalid");
        passwordError.textContent = "";

        return true;
    }

    // Loading state
    function setLoading(loading) {

        isLoading = loading;

        loginButton.disabled = loading;
        email.disabled = loading;
        password.disabled = loading;

        loginButtonText.textContent = loading
            ? "Signing In..."
            : "Sign In";
    }

    // Password visibility
    if (togglePassword) {

        togglePassword.addEventListener("click", () => {

            const isPassword = password.type === "password";

            password.type = isPassword ? "text" : "password";

            togglePassword.textContent = isPassword
                ? "Hide"
                : "Show";

            togglePassword.setAttribute(
                "aria-label",
                isPassword ? "Hide password" : "Show password"
            );
        });
    }

    // Login with email and password
    async function loginUser(event) {

        event.preventDefault();

        if (isLoading) return;

        clearStatus();
        clearErrors();

        const validEmail = validateEmail();
        const validPassword = validatePassword();

        if (!validEmail || !validPassword) {

            showStatus("Please correct the highlighted fields.");

            if (!validEmail) {
                email.focus();
            } else {
                password.focus();
            }

            return;
        }

        const enteredEmail = email.value.trim().toLowerCase();
        const enteredPassword = password.value;

        setLoading(true);
        loader(true);

        try {

            const { data, error } = await sb.auth.signInWithPassword({
                email: enteredEmail,
                password: enteredPassword
            });

            if (error) {

                if (
                    error.message &&
                    error.message.toLowerCase().includes("email not confirmed")
                ) {
                    throw new Error(
                        "Please verify your email address before signing in."
                    );
                }

                throw error;
            }

            if (!data.user || !data.session) {
                throw new Error(
                    "Login session could not be created. Please try again."
                );
            }

            showStatus(
                "Login successful! Redirecting...",
                "success"
            );

            const { data: profile } = await sb.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
            const next = new URLSearchParams(location.search).get("next");
            window.location.replace(next === "cart" ? "cart.html" : profile?.role === "admin" ? "admin.html" : next === "account" ? "account.html" : "index.html");

        } catch (error) {

            console.error("Login error:", error);

            showStatus(
                error.message || "Unable to sign in. Please try again."
            );

            setLoading(false);
            loader(false);
        }
    }

    // Input events
    email.addEventListener("input", () => {

        validateEmail();
        clearStatus();

    });

    password.addEventListener("input", () => {

        validatePassword();
        clearStatus();

    });

    // Form submission
    form.addEventListener("submit", loginUser);

    const forgot = document.createElement("button");
    forgot.type = "button";
    forgot.textContent = "Forgot password?";
    forgot.style.cssText = "background:none;border:0;text-decoration:underline;cursor:pointer;padding:12px 0;font:inherit";
    form.append(forgot);
    forgot.addEventListener("click", async () => {
        if (!validateEmail()) return email.focus();
        const { error } = await sb.auth.resetPasswordForEmail(email.value.trim().toLowerCase(), {
            redirectTo: new URL("reset-password.html", location.href).href
        });
        showStatus(error ? error.message : "If this email is registered, a reset link has been sent.", error ? "error" : "success");
    });

    console.log("Bahcelia email and password login initialized.");

});
