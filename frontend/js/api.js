
const API_BASE_URL = "http://127.0.0.1:5000";

async function checkBackendHealth() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/health`);

        if (!response.ok) {
            throw new Error("Backend request failed");
        }

        const data = await response.json();
        console.log("Backend connected:", data);

        return data;
    } catch (error) {
        console.error("Backend connection error:", error);
        return null;
    }
}

checkBackendHealth();
