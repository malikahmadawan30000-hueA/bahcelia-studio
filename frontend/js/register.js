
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
        otp: document.getElementById("otpCode"),
        otpSection: document.getElementById("otpSection"),
        sendButton: document.getElementById("sendOtpButton"),
        verifyButton: document.getElementById("verifyOtpButton"),
        resendButton: document.getElementById("resendOtpButton"),
        status: document.getElementById("formStatus"),
        addressCounter: document.getElementById("addressCounter")
    };

    let busy = false;
    let pendingEmail = "";
    let otpSent = false;
    let resendTimer = null;
    let resendSeconds = 60;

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

        if (!value) {
            fields.sendButton.disabled = otpSent;
            fields.verifyButton.disabled = !otpSent;
            fields.resendButton.disabled = !otpSent || resendSeconds > 0;
        }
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
            "confirmPasswordError",
            "otpError"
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

    function startResendCooldown() {
        clearInterval(resendTimer);

        resendSeconds = 60;
        fields.resendButton.disabled = true;
        fields.resendButton.textContent = `Resend OTP (${resendSeconds}s)`;

        resendTimer = setInterval(() => {
            resendSeconds--;

            if (resendSeconds <= 0) {
                clearInterval(resendTimer);
                fields.resendButton.disabled = false;
                fields.resendButton.textContent = "Resend OTP";
                return;
            }

            fields.resendButton.textContent =
                `Resend OTP (${resendSeconds}s)`;
        }, 1000);
    }

    // Address character counter
    fields.address.addEventListener("input", () => {
        fields.addressCounter.textContent =
            `${fields.address.value.length}/250`;
    });

    // Allow digits only in phone and OTP fields
    fields.phone.addEventListener("input", () => {
        fields.phone.value = fields.phone.value.replace(/\D/g, "").slice(0, 10);
    });

    fields.otp.addEventListener("input", () => {
        fields.otp.value = fields.otp.value.replace(/\D/g, "").slice(0, 6);
    });

    // Step 1: Create account and send signup OTP
    fields.form.addEventListener("submit", async event => {
        event.preventDefault();

        if (busy || otpSent) return;

        clearErrors();

        const data = getRegistrationData();

        if (!validateRegistration(data)) return;

        pendingEmail = data.email;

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

            otpSent = true;

            fields.otpSection.hidden = false;

            // Keep registration details locked after OTP is sent.
            [
                fields.fullName,
                fields.email,
                fields.countryCode,
                fields.phone,
                fields.address,
                fields.password,
                fields.confirmPassword
            ].forEach(input => {
                input.disabled = true;
            });

            fields.sendButton.hidden = true;
            fields.otp.focus();

            startResendCooldown();

            showStatus(
                "Verification code sent. Please check your email and enter the 6-digit code.",
                "success"
            );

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

    // Step 2: Verify OTP and automatically log in
    fields.verifyButton.addEventListener("click", async () => {
        if (busy || !otpSent) return;

        clearErrors();

        const token = fields.otp.value.trim();

        if (!/^\d{6}$/.test(token)) {
            showError("otpError", "Please enter the complete 6-digit code.");
            return;
        }

        setBusy(true, "Verifying your email...");

        try {
            const { data, error } = await sb.auth.verifyOtp({
                email: pendingEmail,
                token,
                type: "signup"
            });

            if (error) throw error;

            if (!data.session || !data.user) {
                throw new Error(
                    "Email verified, but a login session was not created. Please log in."
                );
            }

            showStatus(
                "Your account is verified! Redirecting...",
                "success"
            );

            clearInterval(resendTimer);

            setTimeout(() => {
                window.location.replace("index.html");
            }, 1000);

        } catch (error) {
            console.error("OTP verification error:", error);

            showError(
                "otpError",
                error.message || "Invalid or expired verification code."
            );

            showStatus(
                "Verification failed. Please check the code and try again.",
                "error"
            );

        } finally {
            setBusy(false);
        }
    });

    // Step 3: Resend signup OTP
    fields.resendButton.addEventListener("click", async () => {
        if (busy || !otpSent || resendSeconds > 0) return;

        setBusy(true, "Sending a new verification code...");

        try {
            const { error } = await sb.auth.resend({
                type: "signup",
                email: pendingEmail
            });

            if (error) throw error;

            startResendCooldown();

            showStatus(
                "A new verification code has been sent to your email.",
                "success"
            );

        } catch (error) {
            console.error("Resend OTP error:", error);

            showStatus(
                error.message || "Could not resend the code. Please try again.",
                "error"
            );

        } finally {
            setBusy(false);
        }
    });

    console.log("Bahcelia password registration initialized.");
});
