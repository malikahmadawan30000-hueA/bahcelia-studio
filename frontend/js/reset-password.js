
document.addEventListener("DOMContentLoaded", async () => {
    const sb = window.bahceliaSupabase;
    const form = document.getElementById("resetForm");

    if (!sb || !form) return;

    const newPassword = document.getElementById("newPassword");
    const confirmPassword = document.getElementById("confirmNewPassword");
    const newError = document.getElementById("newPasswordError");
    const confirmError = document.getElementById("confirmPasswordError");
    const status = document.getElementById("resetStatus");
    const button = document.getElementById("resetButton");
    const buttonText = document.getElementById("resetButtonText");

    function showStatus(message, type = "error") {
        status.textContent = message;
        status.className = `form-status ${type}`;
        status.hidden = false;
    }

    function toggle(input, buttonElement) {
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        buttonElement.textContent = show ? "Hide" : "Show";
    }

    document.getElementById("toggleNew").addEventListener("click", event => {
        toggle(newPassword, event.currentTarget);
    });

    document.getElementById("toggleConfirm").addEventListener("click", event => {
        toggle(confirmPassword, event.currentTarget);
    });

    let recoverySessionAvailable = false;

    try {
        const { data, error } = await sb.auth.getSession();

        if (error) throw error;

        recoverySessionAvailable = Boolean(data.session);

        if (!recoverySessionAvailable) {
            showStatus(
                "This password reset link is invalid or expired. Please request a new reset email."
            );
            button.disabled = true;
        }
    } catch (error) {
        console.error("Reset session error:", error);
        showStatus("Unable to verify your reset link. Please request a new one.");
        button.disabled = true;
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();

        newError.textContent = "";
        confirmError.textContent = "";

        const password = newPassword.value;
        const confirmation = confirmPassword.value;

        const strongPassword =
            password.length >= 8 &&
            password.length <= 72 &&
            /[a-z]/.test(password) &&
            /[A-Z]/.test(password) &&
            /[0-9]/.test(password) &&
            /[^A-Za-z0-9]/.test(password);

        if (!strongPassword) {
            newError.textContent =
                "Use at least 8 characters with lowercase, uppercase, number and special character.";
            return;
        }

        if (password !== confirmation) {
            confirmError.textContent = "Passwords do not match.";
            return;
        }

        if (!recoverySessionAvailable) {
            showStatus("Your reset link is not valid. Request a new one.");
            return;
        }

        button.disabled = true;
        buttonText.textContent = "Updating...";

        try {
            const { error } = await sb.auth.updateUser({
                password
            });

            if (error) throw error;

            showStatus(
                "Your password has been updated. You can now sign in with your new password.",
                "success"
            );

            await sb.auth.signOut();

            form.reset();

            window.setTimeout(() => {
                window.location.replace("login.html");
            }, 1800);

        } catch (error) {
            console.error("Password update error:", error);
            showStatus(error.message || "Could not update your password.");
        } finally {
            button.disabled = false;
            buttonText.textContent = "Update Password";
        }
    });
});
