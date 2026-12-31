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

// The server sends one JSON object per line:
//   {"type":"text","delta":"Here are "}
//   {"type":"products","products":[...]}
//   {"type":"done"}
// Returns null after streaming, or the full result if there is no stream route yet.
export async function streamMessage(userId, message, onEvent, token = null) {
    const request = buildRequest(userId, message, token);
    const response = await fetch(`${SHOPMIND_API_URL}/api/v1/chat/stream`, request);

    if (response.status === 404 || response.status === 405) {
        return sendMessage(userId, message, token);
    }
    if (!response.ok) {
        throw new Error(`ShopMind API failed: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop(); // keep the unfinished line

        for (const line of lines) {
            if (!line.trim()) continue;
            const event = JSON.parse(line);
            if (event.type === "done") return null;
            if (event.type === "error") throw new Error(event.message);
            onEvent(event);
        }
    }

    throw new Error("ShopMind stream ended early");
}