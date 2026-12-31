const SHOPMIND_API_URL = process.env.REACT_APP_SHOPMIND_API_URL;

function buildRequest(userId, message, token) {
    if (!SHOPMIND_API_URL) {
        throw new Error("ShopMind API URL is not configured");
    }

    const headers = {
        "Content-Type": "application/json",
    };

    // Required for authenticated order tracking.
    if (token) {
        headers.Authorization = token.startsWith("Bearer ")
            ? token
            : `Bearer ${token}`;
    }

    return {
        method: "POST",
        headers,
        body: JSON.stringify({ user_id: userId, message }),
    };
}

export async function sendMessage(userId, message, token = null) {
    const request = buildRequest(userId, message, token);
    const response = await fetch(`${SHOPMIND_API_URL}/api/v1/chat`, request);

    if (!response.ok) {
        throw new Error(`ShopMind API failed: ${response.status}`);
    }

    return response.json();
}

export async function streamMessage(userId, message, onEvent, token = null) {
    return sendMessage(userId, message, token);
}