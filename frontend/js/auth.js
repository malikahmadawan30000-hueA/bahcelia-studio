
// BAHCELIA STUDIO - AUTHENTICATION HELPERS

document.addEventListener("DOMContentLoaded", () => {
    const sb = window.bahceliaSupabase;

    if (!sb) {
        console.error("Supabase client is unavailable.");
        return;
    }

    // Get currently logged-in user
    async function getCurrentUser() {
        const { data, error } = await sb.auth.getUser();

        if (error) {
            console.error("Unable to get user:", error.message);
            return null;
        }

        return data.user || null;
    }

    // Get user's profile from Supabase
    async function getUserProfile(userId) {
        if (!userId) return null;

        const { data, error } = await sb
            .from("profiles")
            .select("id, full_name, role, phone, address")
            .eq("id", userId)
            .single();

        if (error) {
            console.error("Unable to get profile:", error.message);
            return null;
        }

        return data;
    }

    // Protect customer-only pages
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

        return { user, profile };
    }

    // Logout current user
    async function logout() {
        const { error } = await sb.auth.signOut();

        if (error) {
            console.error("Logout failed:", error.message);
            alert("Logout failed. Please try again.");
            return;
        }

        window.location.replace("login.html");
    }

    // Attach logout to all logout buttons
    document.querySelectorAll("#logoutButton").forEach(button => {
        button.addEventListener("click", event => {
            event.preventDefault();
            logout();
        });
    });

    // Make helpers available to other frontend scripts
    window.BAHCELIA_AUTH = {
        getCurrentUser,
        getUserProfile,
        requireCustomer,
        logout
    };

    console.log("Bahcelia authentication helpers initialized.");
});
