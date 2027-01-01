
document.addEventListener("DOMContentLoaded", () => {
    const sb = window.bahceliaSupabase;

    if (!sb) {
        console.error("Supabase client is unavailable.");
        return;
    }

    const fields = {
        form: document.getElementById("registerForm"),
        fullName: document.getElementById("fullName"),
        email: document.getElementById("email"),
        countryCode: document.getElementById("countryCode"),
        phone: document.getElementById("phone"),
        address: document.getElementById("address"),
        password: document.getElementById("password"),
        confirmPassword: document.getElementById("confirmPassword"),
        sendButton: document.getElementById("sendOtpButton"),
        status: document.getElementById("formStatus"),
        addressCounter: document.getElementById("addressCounter")
    };

    let busy = false;

    // A code was already sent: details stay locked until it expires.
    try {
        const pending = JSON.parse(sessionStorage.getItem("bahceliaOtp"));
        if (pending?.type === "signup" && Date.now() - pending.sent < 300000) return location.replace("verify.html");
    } catch {}

    // Full-screen loading overlay
    const overlay = document.createElement("div");
    overlay.id = "registrationLoadingOverlay";
    overlay.innerHTML = `
        <div class="registration-loader-box">
            <img src="assets/logo.webp" alt="" width="180" height="58" style="animation:breathe 1.3s ease-in-out infinite;margin:0 auto 12px;display:block">
            <p id="registrationLoadingText">Please wait...</p>
        </div>
    `;

    const overlayStyle = document.createElement("style");
    overlayStyle.textContent = `
        #registrationLoadingOverlay {
            position: fixed;
            inset: 0;
            z-index: 99999;
            display: none;
            align-items: center;
            justify-content: center;
            background: rgba(15, 35, 27, .72);
            backdrop-filter: blur(5px);
            cursor: wait;
        }

        #registrationLoadingOverlay.active {
            display: flex;
        }

        .registration-loader-box {
            background: #fff;
            padding: 30px 40px;
            border-radius: 16px;
            text-align: center;
            color: #18382d;
            font-family: Arial, sans-serif;
            box-shadow: 0 15px 50px rgba(0,0,0,.2);
        }

        .registration-spinner {
            width: 38px;
            height: 38px;
            margin: 0 auto 15px;
            border: 4px solid #e4ebe5;
            border-top-color: #244b3c;
            border-radius: 50%;
            animation: registrationSpin .8s linear infinite;
        }

        @keyframes registrationSpin {
            to { transform: rotate(360deg); }
        }

        body.registration-busy {
            overflow: hidden;
        }
    `;

    document.head.appendChild(overlayStyle);
    document.body.appendChild(overlay);

    const loadingText = overlay.querySelector("#registrationLoadingText");

    function setBusy(value, message = "Please wait...") {
        busy = value;

        loader(value);
        document.body.classList.toggle("registration-busy", value);
        loadingText.textContent = message;

        fields.form.querySelectorAll("input, textarea, select, button")
            .forEach(control => {
                control.disabled = value;
            });

    }

    function showStatus(message, type = "info") {
        fields.status.textContent = message;
        fields.status.className = `form-status ${type}`;
    }

    function clearErrors() {
        [
            "nameError",
            "emailError",
            "phoneError",
            "addressError",
            "passwordError",
            "confirmPasswordError"
        ].forEach(id => {
            const element = document.getElementById(id);
            if (element) element.textContent = "";
        });

        showStatus("");
    }

    function showError(id, message) {
        const element = document.getElementById(id);
        if (element) element.textContent = message;
    }

    function getRegistrationData() {
        return {
            fullName: fields.fullName.value.trim(),
            email: fields.email.value.trim().toLowerCase(),
            phone: fields.countryCode.value + fields.phone.value.trim(),
            address: fields.address.value.trim(),
            password: fields.password.value,
            confirmPassword: fields.confirmPassword.value
        };
    }

    function validateRegistration(data) {
        let valid = true;

        if (!validName(data.fullName)) {
            showError("nameError", "Use letters and spaces only, 2 to 25 characters.");
            valid = false;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
            showError("emailError", "Please enter a valid email address.");
            valid = false;
        }

        if (!/^\d{10}$/.test(fields.phone.value.trim())) {
            showError("phoneError", "Enter exactly 10 mobile digits.");
            valid = false;
        }

        if (data.address.length < 5 || data.address.length > 250) {
            showError("addressError", "Address must be 5 to 250 characters.");
            valid = false;
        }

        if (data.password.length < 8) {
            showError("passwordError", "Password must be at least 8 characters.");
            valid = false;
        }

        if (data.password !== data.confirmPassword) {
            showError("confirmPasswordError", "Passwords do not match.");
            valid = false;
        }

        return valid;
    }

    // Address character counter
    fields.address.addEventListener("input", () => {
        fields.addressCounter.textContent =
            `${fields.address.value.length}/250`;
    });

    // Digits only in the phone field
    fields.phone.addEventListener("input", () => {
        fields.phone.value = fields.phone.value.replace(/\D/g, "").slice(0, 10);
    });

    // Step 1: Create account and send signup OTP
    fields.form.addEventListener("submit", async event => {
        event.preventDefault();

        if (busy) return;

        clearErrors();

        const data = getRegistrationData();

        if (!validateRegistration(data)) return;

        setBusy(true, "Creating your account and sending verification code...");

        try {
            const { data: taken, error: checkError } = await sb.rpc("account_exists", { p_email: data.email, p_phone: data.phone });
            if (!checkError && (taken.email || taken.phone)) {
                if (taken.email) showError("emailError", "This email is already registered. Please sign in.");
                if (taken.phone) showError("phoneError", "This mobile number is already registered.");
                showStatus(taken.email && taken.phone ? "This email and mobile number are already registered." : `This ${taken.email ? "email" : "mobile number"} is already registered.`, "error");
                return;
            }
            const { data: signupData, error } = await sb.auth.signUp({
                email: data.email,
                password: data.password,
                options: {
                    data: {
                        full_name: data.fullName,
                        phone: data.phone,
                        address: data.address
                    }
                }
            });

            if (error) {
                throw error;
            }

            // Supabase may return an existing unconfirmed user without
            // creating a fresh account. Do not treat that as a new signup.
            if (
                signupData.user &&
                Array.isArray(signupData.user.identities) &&
                signupData.user.identities.length === 0
            ) {
                throw new Error(
                    "This email may already be registered. Please log in or use another email."
                );
            }

            sessionStorage.setItem("bahceliaOtp", JSON.stringify({ email: data.email, type: "signup", sent: Date.now() }));
            location.replace("verify.html");

        } catch (error) {
            console.error("Registration error:", error);

            showStatus(
                error.message || "Unable to create account. Please try again.",
                "error"
            );

        } finally {
            setBusy(false);
        }
    });
});
