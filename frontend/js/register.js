
document.addEventListener("DOMContentLoaded", () => {
    const sb = window.bahceliaSupabase;
    const form = document.getElementById("registerForm");

    if (!sb || !form) return;

    const fields = {
        fullName: document.getElementById("fullName"),
        email: document.getElementById("email"),
        phone: document.getElementById("phone"),
        countryCode: document.getElementById("countryCode"),
        address: document.getElementById("address"),
        password: document.getElementById("password"),
        confirmPassword: document.getElementById("confirmPassword")
    };

    const errors = {
        fullName: document.getElementById("nameError"),
        email: document.getElementById("emailError"),
        phone: document.getElementById("phoneError"),
        address: document.getElementById("addressError"),
        password: document.getElementById("passwordError"),
        confirmPassword: document.getElementById("confirmError")
    };

    const status = document.getElementById("formStatus");
    const submitButton = form.querySelector('[type="submit"]');

    function showStatus(message, type = "error") {
        status.textContent = message;
        status.className = `form-status ${type}`;
        status.hidden = false;
    }

    function clearStatus() {
        status.textContent = "";
        status.hidden = true;
    }

    function setError(key, message) {
        fields[key].classList.add("invalid");
        fields[key].classList.remove("valid");
        errors[key].textContent = message;
    }

    function setValid(key) {
        fields[key].classList.remove("invalid");
        fields[key].classList.add("valid");
        errors[key].textContent = "";
    }

    function validateName() {
        const value = fields.fullName.value.trim();

        if (!/^[A-Za-z]{3,20}$/.test(value)) {
            setError("fullName", "Use 3–20 English letters only, without spaces.");
            return false;
        }

        setValid("fullName");
        return true;
    }

    function validateEmail() {
        const value = fields.email.value.trim();
        const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!value || value.length > 45 || !pattern.test(value)) {
            setError("email", "Enter a valid email (maximum 45 characters).");
            return false;
        }

        setValid("email");
        return true;
    }

    function validatePhone() {
        fields.phone.value = fields.phone.value.replace(/\D/g, "").slice(0, 10);

        if (!/^\d{10}$/.test(fields.phone.value)) {
            setError("phone", "Phone number must contain exactly 10 digits.");
            return false;
        }

        setValid("phone");
        return true;
    }

    function validateAddress() {
        const value = fields.address.value.trim();

        if (value.length < 5 || value.length > 55) {
            setError("address", "Address must be between 5 and 55 characters.");
            return false;
        }

        setValid("address");
        return true;
    }

    function updateChecklist() {
        const password = fields.password.value;

        const checks = {
            length: password.length >= 8 && password.length <= 12,
            lower: /[a-z]/.test(password),
            upper: /[A-Z]/.test(password),
            number: /[0-9]/.test(password),
            special: /[^A-Za-z0-9]/.test(password)
        };

        const items = [
            ["lengthCheck", checks.length, "8–12 characters"],
            ["lowerCheck", checks.lower, "One lowercase letter"],
            ["upperCheck", checks.upper, "One uppercase letter"],
            ["numberCheck", checks.number, "One number"],
            ["specialCheck", checks.special, "One special character"]
        ];

        items.forEach(([id, passed, label]) => {
            const element = document.getElementById(id);
            element.textContent = `${passed ? "✓" : "✕"} ${label}`;
            element.classList.toggle("checked", passed);
        });

        return Object.values(checks).every(Boolean);
    }

    function validatePassword() {
        if (!updateChecklist()) {
            setError("password", "Please meet all password requirements.");
            return false;
        }

        setValid("password");
        return true;
    }

    function validateConfirmPassword() {
        if (
            !fields.confirmPassword.value ||
            fields.password.value !== fields.confirmPassword.value
        ) {
            setError("confirmPassword", "Passwords do not match.");
            return false;
        }

        setValid("confirmPassword");
        return true;
    }

    fields.fullName.addEventListener("input", () => {
        validateName();
        clearStatus();
    });

    fields.email.addEventListener("input", () => {
        validateEmail();
        clearStatus();
    });

    fields.phone.addEventListener("input", () => {
        validatePhone();
        clearStatus();
    });

    fields.address.addEventListener("input", () => {
        document.getElementById("addressCounter").textContent =
            `${fields.address.value.length}/55`;
        validateAddress();
        clearStatus();
    });

    fields.password.addEventListener("input", () => {
        validatePassword();
        if (fields.confirmPassword.value) validateConfirmPassword();
        clearStatus();
    });

    fields.confirmPassword.addEventListener("input", () => {
        validateConfirmPassword();
        clearStatus();
    });

    document.querySelectorAll(".toggle-password").forEach(button => {
        button.addEventListener("click", () => {
            const input = document.getElementById(button.dataset.target);
            const show = input.type === "password";

            input.type = show ? "text" : "password";
            button.textContent = show ? "Hide" : "Show";
            button.setAttribute("aria-label", show ? "Hide password" : "Show password");
        });
    });

    form.addEventListener("submit", async event => {
        event.preventDefault();
        clearStatus();

        const valid = [
            validateName(),
            validateEmail(),
            validatePhone(),
            validateAddress(),
            validatePassword(),
            validateConfirmPassword()
        ].every(Boolean);

        if (!valid) {
            showStatus("Please correct the highlighted fields.", "error");
            form.querySelector(".invalid")?.focus();
            return;
        }

        const fullName = fields.fullName.value.trim();
        const email = fields.email.value.trim().toLowerCase();
        const phone = fields.countryCode.value + fields.phone.value;
        const address = fields.address.value.trim();
        const password = fields.password.value;

        submitButton.disabled = true;
        submitButton.textContent = "Creating Account...";

        try {
            const { data, error } = await sb.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        full_name: fullName,
                        phone,
                        address
                    },
                    emailRedirectTo: `${window.location.origin}/login.html`
                }
            });

            if (error) throw error;

            if (data.session) {
                showStatus(
                    "Account created successfully. You are signed in!",
                    "success"
                );
            } else {
                showStatus(
                    "Account created. Please check your email and confirm your email address before signing in.",
                    "success"
                );
            }

            form.reset();
            document.getElementById("addressCounter").textContent = "0/55";
            updateChecklist();

            Object.keys(fields).forEach(key => {
                fields[key].classList.remove("valid", "invalid");
            });

            Object.values(errors).forEach(element => {
                element.textContent = "";
            });

        } catch (error) {
            console.error("Registration error:", error);
            showStatus(
                error.message || "Registration failed. Please try again.",
                "error"
            );
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "Create My Account";
        }
    });

    updateChecklist();
});
