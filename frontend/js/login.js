
document.addEventListener("DOMContentLoaded", () => {
    const sb = window.bahceliaSupabase;

    const form = document.getElementById("loginForm");
    const email = document.getElementById("loginEmail");
    const password = document.getElementById("loginPassword");
    const emailError = document.getElementById("emailError");
    const passwordError = document.getElementById("passwordError");
    const status = document.getElementById("loginStatus");
    const button = document.getElementById("loginButton");
    const buttonText = document.getElementById("loginButtonText");
    const toggle = document.getElementById("togglePassword");
    const forgot = document.getElementById("forgotPassword");

    if (!sb || !form) return;

    function showStatus(message, type = "error") {
        status.textContent = message;
        status.className = `form-status ${type}`;
        status.hidden = false;
    }

    function clearStatus() {
        status.textContent = "";
        status.hidden = true;
    }

    function validateEmail() {
        const value = email.value.trim();
        const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!value || value.length > 45 || !pattern.test(value)) {
            email.classList.add("invalid");
            emailError.textContent = "Enter a valid email address (maximum 45 characters).";
            return false;
        }

        email.classList.remove("invalid");
        emailError.textContent = "";
        return true;
    }

    function validatePassword() {
        if (!password.value) {
            password.classList.add("invalid");
            passwordError.textContent = "Password is required.";
            return false;
        }

        password.classList.remove("invalid");
        passwordError.textContent = "";
        return true;
    }

    toggle.addEventListener("click", () => {
        const show = password.type === "password";
        password.type = show ? "text" : "password";
        toggle.textContent = show ? "Hide" : "Show";
        toggle.setAttribute("aria-label", show ? "Hide password" : "Show password");
    });

    email.addEventListener("input", () => {
        validateEmail();
        clearStatus();
    });

    password.addEventListener("input", () => {
        validatePassword();
        clearStatus();
    });

    form.addEventListener("submit", async event => {
        event.preventDefault();
        clearStatus();

        if (!validateEmail() || !validatePassword()) {
            showStatus("Please correct the highlighted fields.", "error");
            return;
        }

        button.disabled = true;
        buttonText.textContent = "Signing In...";

        try {
            const { data, error } = await sb.auth.signInWithPassword({
                email: email.value.trim().toLowerCase(),
                password: password.value
            });

            if (error) throw error;
            if (!data.session) throw new Error("Login session was not created.");

            window.location.replace("index.html");

        } catch (error) {
            console.error("Login error:", error);

            const message = (error.message || "").toLowerCase();

            if (message.includes("email not confirmed")) {
                showStatus("Please confirm your email address before signing in.");
            } else {
                showStatus("Incorrect email or password. Please try again.");
            }
        } finally {
            button.disabled = false;
            buttonText.textContent = "Sign In";
        }
    });

    forgot.addEventListener("click", async event => {
        event.preventDefault();
        clearStatus();

        if (!validateEmail()) {
            showStatus("Enter your registered email address first.");
            email.focus();
            return;
        }

        forgot.style.pointerEvents = "none";
        forgot.textContent = "Sending...";

        try {
            const { error } = await sb.auth.resetPasswordForEmail(
                email.value.trim().toLowerCase(),
                {
                    redirectTo: `${window.location.origin}/reset-password.html`
                }
            );

            if (error) throw error;

            showStatus(
                "If an account exists for this email, a password reset link has been sent. Check your inbox.",
                "success"
            );
        } catch (error) {
            console.error("Password reset request error:", error);
            showStatus(error.message || "Could not send the reset email.");
        } finally {
            forgot.style.pointerEvents = "";
            forgot.textContent = "Forgot Password?";
        }
    });
});
