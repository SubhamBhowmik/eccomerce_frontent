
import { useState, useEffect, useRef } from "react";
import styles from "./ShopMindChat.module.css";
import ParticleOrb from "./ParticleOrb.jsx";
import { streamMessage } from "../../api/shopmindService";
import RecommendedProductCard from "./RecommendedProductCard";

const QUICK_PROMPTS = [
    "Recommend wireless headphones",
    "Show me today's best offers",
    "Find products under ₹2,000",
];

function Spark() {
    return (
        <svg
            viewBox="0 0 24 24"
            width="1em"
            height="1em"
            fill="currentColor"
            aria-hidden="true"
        >
            <path d="M10 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM18 14l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" />
        </svg>
    );
}

// Reveals a reply a few characters at a time.
function TypedText({ text, onType, onDone }) {
    const [count, setCount] = useState(0);
    const characters = Array.from(text);

    useEffect(() => {
        if (count >= characters.length) {
            onDone();
            return;
        }

        onType();

        const timer = setTimeout(() => {
            setCount(count + 2);
        }, 25);

        return () => clearTimeout(timer);
    }, [count]);

    return (
        <p>
            {characters.slice(0, count).join("")}
            <span className={styles.cursor} aria-hidden="true" />
        </p>
    );
}

function ShopMindChat() {
    const [isOpen, setIsOpen] = useState(false);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const [messages, setMessages] = useState([]);
    const endRef = useRef(null);

    // Reuse the same guest ID across visits.
    const [userId] = useState(() => {
        let id = localStorage.getItem("shopmind_user_id");

        if (!id) {
            id = `guest_${crypto.randomUUID()} `;
            localStorage.setItem("shopmind_user_id", id);
        }

        return id;
    });

    // Keep the newest message in view.
    useEffect(() => {
        const last = messages[messages.length - 1];

        if (last?.streaming) {
            followTyping();
        } else if (last) {
            endRef.current?.scrollIntoView({ block: "end" });
        }
    }, [messages, loading, isOpen]);

    const addMessage = (item) => {
        setMessages((previous) => [...previous, item]);
    };

    // Follow typing unless the shopper has scrolled up.
    const followTyping = () => {
        const box = endRef.current?.parentElement;

        if (
            box &&
            box.scrollHeight - box.scrollTop - box.clientHeight < 80
        ) {
            box.scrollTop = box.scrollHeight;
        }
    };

    const finishTyping = (index) => {
        setMessages((previous) =>
            previous.map((item, i) =>
                i === index ? { ...item, typing: false } : item
            )
        );
    };

    const handleSend = async (text = message) => {
        const userMessage = text.trim();

        if (!userMessage || loading) return;

        addMessage({
            role: "user",
            text: userMessage,
        });

        setMessage("");
        setLoading(true);

        let started = false;

        const onEvent = (event) => {
            if (!started) {
                started = true;

                addMessage({
                    role: "assistant",
                    text: "",
                    products: [],
                    streaming: true,
                });
            }

            setMessages((previous) => {
                const last = previous[previous.length - 1];

                if (!last || last.role !== "assistant") {
                    return previous;
                }

                let updatedProducts = last.products || [];

                // Accumulate products from streaming events.
                if (event.type === "products" && Array.isArray(event.products)) {
                    const productMap = new Map(
                        updatedProducts.map((product) => [
                            product.product_id,
                            product,
                        ])
                    );

                    event.products.forEach((product) => {
                        productMap.set(product.product_id, product);
                    });

                    updatedProducts = Array.from(productMap.values());
                }

                return [
                    ...previous.slice(0, -1),
                    {
                        ...last,
                        text:
                            last.text +
                            (event.type === "text" ? event.delta || "" : ""),
                        products: updatedProducts,
                    },
                ];
            });
        };

        try {
            const result = await streamMessage(
                userId,
                userMessage,
                onEvent
            );

            // Handle non-streaming response.
            if (result) {
                addMessage({
                    role: "assistant",
                    text: result.response || "",
                    products: result.products || [],
                    typing: true,
                });
            }
        } catch (error) {
            addMessage({
                role: "assistant",
                text: "I couldn't connect. Please send your message again.",
            });

            console.error("ShopMind error:", error);
        } finally {
            setMessages((previous) =>
                previous.map((item) =>
                    item.streaming
                        ? { ...item, streaming: false }
                        : item
                )
            );

            setLoading(false);
        }
    };

    if (!isOpen) {
        return (
            <button
                className={styles.launcher}
                onClick={() => setIsOpen(true)}
            >
                <Spark />
                Ask ShopMind AI
            </button>
        );
    }

    return (
        <section
            className={styles.chatWindow}
            aria-label="ShopMind AI chat"
        >
            <header className={styles.header}>
                <span className={styles.avatar}>
                    <Spark />
                </span>

                <div>
                    <h3>ShopMind AI</h3>
                    <span className={styles.online}>Online</span>
                </div>

                <button
                    className={styles.closeButton}
                    onClick={() => setIsOpen(false)}
                    aria-label="Close chat"
                >
                    ×
                </button>
            </header>

            <div className={styles.messages} aria-live="polite">
                {messages.length === 0 && (
                    <div className={styles.welcome}>
                        <span className={styles.orb}>
                            <Spark />
                        </span>

                        <h2>Hi, I'm ShopMind</h2>
                        <p>What are you shopping for today?</p>
                    </div>
                )}

                {messages.map((item, index) => {
                    console.log(
                        "ShopMind product count:",
                        item.products?.length || 0
                    );

                    return (
                        <div
                            key={index}
                            className={
                                item.role === "user"
                                    ? styles.userMessage
                                    : styles.assistantMessage
                            }
                        >
                            {item.typing ? (
                                <TypedText
                                    text={item.text}
                                    onType={followTyping}
                                    onDone={() => finishTyping(index)}
                                />
                            ) : (
                                <p>
                                    {item.text}
                                    {item.streaming && (
                                        <span
                                            className={styles.cursor}
                                            aria-hidden="true"
                                        />
                                    )}
                                </p>
                            )}

                            {item.products?.map((product) => (
                                <RecommendedProductCard
                                    key={product.product_id}
                                    recommendation={product}
                                />
                            ))}
                        </div>
                    );
                })}

                {loading &&
                    messages[messages.length - 1]?.role === "user" && (
                        <div
                            className={styles.typing}
                            role="status"
                            aria-label="ShopMind is thinking"
                        >
                            <ParticleOrb />
                        </div>
                    )}

                <div ref={endRef} />
            </div>

            <div
                className={
                    messages.length
                        ? styles.promptRow
                        : styles.quickPrompts
                }
            >
                {QUICK_PROMPTS.map((prompt) => (
                    <button
                        key={prompt}
                        onClick={() => handleSend(prompt)}
                        disabled={loading}
                    >
                        <Spark />
                        {prompt}
                    </button>
                ))}
            </div>

            <form
                className={styles.inputArea}
                onSubmit={(event) => {
                    event.preventDefault();
                    handleSend();
                }}
            >
                <div className={styles.composer}>
                    <input
                        value={message}
                        onChange={(event) => setMessage(event.target.value)}
                        placeholder="Ask about any product"
                        aria-label="Your message"
                    />

                    <button
                        type="submit"
                        disabled={loading || !message.trim()}
                        aria-label="Send"
                    >
                        ↑
                    </button>
                </div>

                <small>
                    AI can make mistakes. Check product details before buying.
                </small>
            </form>
        </section>
    );
}

export default ShopMindChat;