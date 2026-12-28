/* =========================================
   BAHCELIA STUDIO - AUTHENTICATION HELPERS
========================================= */

(() => {
    const sb = window.bahceliaSupabase;

    if (!sb) {
        console.error("Supabase client is unavailable.");
        return;
    }

    // Read the persisted session locally first.
    // Supabase handles token refresh when the session needs it.
    async function getCurrentUser() {
        const { data, error } = await sb.auth.getSession();

        if (error) {
            console.error("Unable to read session:", error.message);
            return null;
        }

        return data.session?.user || null;
    }

    async function getUserProfile(userId) {
        if (!userId) return null;

        const { data, error } = await sb
            .from("profiles")
            .select("id, full_name, role, phone, address, avatar_url")
            .eq("id", userId)
            .maybeSingle();

        if (error) {
            console.error("Unable to get profile:", error.message);
            return null;
        }

        return data || null;
    }

    async function requireCustomer() {
        const user = await getCurrentUser();

        if (!user) {
            window.location.replace("login.html");
            return null;
        }

        const profile = await getUserProfile(user.id);

        if (!profile || profile.role !== "customer") {
            window.location.replace("index.html");
            return null;
        }

        // Return both so the account page does not fetch the profile again.
        return { user, profile };
    }

    async function logout() {
        const { error } = await sb.auth.signOut();

        if (error) {
            console.error("Logout failed:", error.message);
            alert("Logout failed. Please try again.");
            return;
        }

        window.location.replace("login.html");
    }

    // Expose helpers immediately.
    window.BAHCELIA_AUTH = {
        getCurrentUser,
        getUserProfile,
        requireCustomer,
        logout
    };

    // Attach logout handlers.
    document.querySelectorAll("#logoutButton").forEach(button => {
        button.addEventListener("click", event => {
            event.preventDefault();
            logout();
        });
    });

    console.log("Bahcelia authentication helpers initialized.");
})();