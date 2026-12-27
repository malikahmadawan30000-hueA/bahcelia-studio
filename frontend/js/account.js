
/* =========================================
   BAHCELIA STUDIO - CUSTOMER ACCOUNT
========================================= */

document.addEventListener("DOMContentLoaded", async () => {
    const auth = window.BAHCELIA_AUTH;
    const supabase = window.bahceliaSupabase;

    // Check Supabase connection
    if (!auth || !supabase) {
        console.error("Bahcelia authentication is unavailable.");
        return;
    }

    // HTML elements
    const profileName = document.getElementById("profileName");
    const profileEmail = document.getElementById("profileEmail");
    const accountAvatar = document.getElementById("accountAvatar");

    const accountForm = document.getElementById("accountForm");
    const fullNameInput = document.getElementById("accountFullName");
    const emailInput = document.getElementById("accountEmail");
    const phoneInput = document.getElementById("accountPhone");
    const addressInput = document.getElementById("accountAddress");

    const saveButton = document.getElementById("accountSaveButton");
    const statusMessage = document.getElementById("accountStatus");

    // Set current year
    const yearElement = document.getElementById("currentYear");

    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }

    let currentUser = null;

    // Show status messages
    function showStatus(message, type) {
        if (!statusMessage) return;

        statusMessage.textContent = message;
        statusMessage.className = `account-status ${type || ""}`;
    }

    // Load customer information
    async function loadAccount() {
        try {
            const result = await auth.requireCustomer();

            if (!result) {
                return;
            }

            currentUser = result.user;

            const profile = await auth.getUserProfile(currentUser.id);

            if (!profile || profile.role !== "customer") {
                window.location.replace("index.html");
                return;
            }

            // Display profile information
            const name = profile.full_name || "Customer";

            profileName.textContent = name;
            profileEmail.textContent = currentUser.email || "";

            accountAvatar.textContent =
                name.trim().charAt(0).toUpperCase() || "B";

            // Fill form fields
            fullNameInput.value = profile.full_name || "";
            emailInput.value = currentUser.email || "";
            phoneInput.value = profile.phone || "";
            addressInput.value = profile.address || "";

        } catch (error) {
            console.error("Account loading error:", error);
            showStatus(
                "Unable to load your account. Please refresh the page.",
                "error"
            );
        }
    }

    // Save updated profile
    accountForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (!currentUser) {
            showStatus("Please log in again.", "error");
            return;
        }

        const fullName = fullNameInput.value.trim();
        const phone = phoneInput.value.trim();
        const address = addressInput.value.trim();

        // Basic validation
        if (fullName.length < 3 || fullName.length > 50) {
            showStatus(
                "Full name must be between 3 and 50 characters.",
                "error"
            );
            fullNameInput.focus();
            return;
        }

        if (phone.length > 20) {
            showStatus(
                "Phone number cannot exceed 20 characters.",
                "error"
            );
            phoneInput.focus();
            return;
        }

        if (address.length > 200) {
            showStatus(
                "Address cannot exceed 200 characters.",
                "error"
            );
            addressInput.focus();
            return;
        }

        // Prevent multiple submissions
        saveButton.disabled = true;
        saveButton.textContent = "Saving...";
        showStatus("", "");

        try {
            const { data, error } = await supabase
                .from("profiles")
                .update({
                    full_name: fullName,
                    phone: phone || null,
                    address: address || null
                })
                .eq("id", currentUser.id)
                .select("id, full_name, phone, address, role")
                .single();

            if (error) {
                throw error;
            }

            if (!data || data.role !== "customer") {
                throw new Error("Unable to verify your customer profile.");
            }

            // Update displayed information
            profileName.textContent = data.full_name;
            accountAvatar.textContent =
                data.full_name.trim().charAt(0).toUpperCase() || "B";

            phoneInput.value = data.phone || "";
            addressInput.value = data.address || "";

            showStatus(
                "Your account information has been updated successfully!",
                "success"
            );

        } catch (error) {
            console.error("Profile update error:", error);

            showStatus(
                error.message || "Unable to save changes. Please try again.",
                "error"
            );

        } finally {
            saveButton.disabled = false;
            saveButton.textContent = "Save Changes";
        }
    });

    // Load account when page opens
    await loadAccount();

    console.log("Bahcelia customer account initialized.");
});
