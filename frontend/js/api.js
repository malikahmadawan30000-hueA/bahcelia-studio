
// --------------------------------------------------
// BAHCELIA STUDIO - API CONFIGURATION
// --------------------------------------------------

const IS_LOCAL =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

const API_BASE_URL = IS_LOCAL
    ? "http://127.0.0.1:5000"
    : window.location.origin;


// --------------------------------------------------
// BACKEND HEALTH CHECK
// --------------------------------------------------

async function checkBackendHealth() {

    try {

        const response = await fetch(
            `${API_BASE_URL}/api/health`
        );

        if (!response.ok) {
            throw new Error(
                `Backend request failed: ${response.status}`
            );
        }

        const data = await response.json();

        console.log("Bahcelia backend connected:", data);

        return data;

    } catch (error) {

        console.error(
            "Bahcelia backend connection error:",
            error
        );

        return null;
    }
}


// --------------------------------------------------
// API CONFIGURATION EXPORT
// --------------------------------------------------

window.BAHCELIA_API = {
    baseURL: API_BASE_URL,
    checkHealth: checkBackendHealth
};


// --------------------------------------------------
// INITIAL CONNECTION CHECK
// --------------------------------------------------

checkBackendHealth();
