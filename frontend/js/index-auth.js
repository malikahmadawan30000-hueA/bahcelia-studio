/* =========================================
   BAHCELIA STUDIO — HOMEPAGE AUTH
   Shows customer profile photo and account link
========================================= */

(() => {
    const auth = window.BAHCELIA_AUTH;

    const elements = {
        signIn: document.getElementById("signInLink"),
        register: document.getElementById("registerLink"),
        account: document.getElementById("accountLink"),
        footerSignIn: document.getElementById("footerSignInLink"),
        footerRegister: document.getElementById("footerRegisterLink"),
        footerAccount: document.getElementById("footerAccountLink")
    };

    function show(element, visible) {
        if (element) element.hidden = !visible;
    }

    function showGuestLinks() {
        show(elements.signIn, true);
        show(elements.register, true);
        show(elements.account, false);

        show(elements.footerSignIn, true);
        show(elements.footerRegister, true);
        show(elements.footerAccount, false);
    }

    function showCustomerLinks() {
        show(elements.signIn, false);
        show(elements.register, false);
        show(elements.account, true);

        show(elements.footerSignIn, false);
        show(elements.footerRegister, false);
        show(elements.footerAccount, true);
    }

    function renderAccountLink(user, profile) {
        const link = elements.account;
        if (!link) return;

        const name =
            profile?.full_name ||
            user?.user_metadata?.full_name ||
            user?.email?.split("@")[0] ||
            "My Profile";

        link.href = "account.html";
        link.classList.add("header-profile-link");
        link.setAttribute("aria-label", "Open your account");
        link.replaceChildren();

        const nameSpan = document.createElement("span");
        nameSpan.className = "header-profile-name";
        nameSpan.textContent = name;

        const initial = document.createElement("span");
        initial.className = "header-profile-initial";
        initial.textContent = name.trim().charAt(0).toUpperCase() || "B";

        const avatarUrl = profile?.avatar_url;

        if (avatarUrl) {
            const image = document.createElement("img");
            image.src = avatarUrl;
            image.alt = "Profile photo";
            image.className = "header-profile-photo";

            image.onerror = () => {
                image.replaceWith(initial);
            };

            link.append(image, nameSpan);
        } else {
            link.append(initial, nameSpan);
        }
    }

    async function initializeHomepageAuth() {
        if (!auth) {
            console.error("Bahcelia authentication helpers are unavailable.");
            showGuestLinks();
            return;
        }

        try {
            const user = await auth.getCurrentUser();

            if (!user) {
                showGuestLinks();
                return;
            }

            const profile = await auth.getUserProfile(user.id);

            if (profile?.role === "customer") {
                showCustomerLinks();
                renderAccountLink(user, profile);
                return;
            }

            // Hide customer-only links for other account types.
            show(elements.signIn, false);
            show(elements.register, false);
            show(elements.account, false);

            show(elements.footerSignIn, false);
            show(elements.footerRegister, false);
            show(elements.footerAccount, false);

        } catch (error) {
            console.error("Homepage authentication error:", error);
            showGuestLinks();
        }
    }

    initializeHomepageAuth();
})();