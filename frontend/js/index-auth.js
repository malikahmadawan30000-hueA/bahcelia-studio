
document.addEventListener("DOMContentLoaded", async () => {
    const auth = window.BAHCELIA_AUTH;

    if (!auth) {
        console.error("Bahcelia authentication helpers are unavailable.");
        return;
    }

    const elements = {
        signIn: document.getElementById("signInLink"),
        register: document.getElementById("registerLink"),
        account: document.getElementById("accountLink"),
        logout: document.getElementById("logoutButton"),
        footerSignIn: document.getElementById("footerSignInLink"),
        footerRegister: document.getElementById("footerRegisterLink"),
        footerAccount: document.getElementById("footerAccountLink")
    };

    function show(element, visible) {
        if (element) {
            element.hidden = !visible;
        }
    }

    try {
        const user = await auth.getCurrentUser();

        if (!user) {
            show(elements.signIn, true);
            show(elements.register, true);
            show(elements.account, false);
            show(elements.logout, false);

            show(elements.footerSignIn, true);
            show(elements.footerRegister, true);
            show(elements.footerAccount, false);

            return;
        }

        const profile = await auth.getUserProfile(user.id);

        if (profile && profile.role === "customer") {
            show(elements.signIn, false);
            show(elements.register, false);
            show(elements.account, true);
            show(elements.logout, true);

            show(elements.footerSignIn, false);
            show(elements.footerRegister, false);
            show(elements.footerAccount, true);
        } else {
            show(elements.signIn, true);
            show(elements.register, false);
            show(elements.account, false);
            show(elements.logout, true);

            show(elements.footerSignIn, false);
            show(elements.footerRegister, false);
            show(elements.footerAccount, false);
        }

    } catch (error) {
        console.error("Homepage authentication error:", error);
    }
});
