import { useState, useRef, useEffect } from "react";
import { sendMessage } from "../services/chatApi";

export default function Chat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = async () => {
    if (!input.trim()) return;

    setError("");
    const userText = input.trim();
    setMessages((prev) => [...prev, { role: "user", text: userText }]);
    setInput("");
    setLoading(true);

    try {
      const res = await sendMessage({ message: userText });
      const reply = res.data.reply || "I couldn't generate a response. Please try again.";
      setMessages((prev) => [...prev, { role: "assistant", text: reply }]);
    } catch (err) {
      console.error("Chat send error:", err);
      setError(err.response?.data?.error || err.response?.data?.message || "Unable to send message. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: "24px" }}>
      <h1>AI Career Chat</h1>
      <p>Ask questions about your resume, job search, or career growth.</p>

      <div style={{ minHeight: "420px", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px", padding: "18px", marginTop: "20px", background: "rgba(255,255,255,0.03)" }}>
        {messages.length === 0 && !loading ? (
          <div style={{ color: "#b0b0b0", padding: "24px 0" }}>Send a message to start the conversation.</div>
        ) : (
          messages.map((msg, index) => (
            <div key={index} style={{ marginBottom: "18px", display: "flex", flexDirection: "column", gap: "6px" }}>
              <span style={{ fontWeight: 600, color: msg.role === "user" ? "#8ab4f8" : "#f3f4f6" }}>
                {msg.role === "user" ? "You" : "AI"}
              </span>
              <div style={{ padding: "14px", background: msg.role === "user" ? "rgba(138,180,248,0.14)" : "rgba(255,255,255,0.08)", borderRadius: "14px" }}>
                {msg.text}
              </div>
            </div>
          ))
        )}
        {loading && (
          <div style={{ marginBottom: "18px", display: "flex", flexDirection: "column", gap: "6px" }}>
            <span style={{ fontWeight: 600, color: "#f3f4f6" }}>AI</span>
            <div style={{ padding: "14px", background: "rgba(255,255,255,0.08)", borderRadius: "14px" }}>Thinking...</div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      {error && <div style={{ marginTop: "16px", color: "#ffbaba", background: "rgba(255, 77, 79, 0.12)", padding: "12px 16px", borderRadius: "12px" }}>{error}</div>}

      <div style={{ marginTop: "22px", display: "flex", gap: "12px", alignItems: "flex-end" }}>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), handleSend())}
          placeholder="Ask anything about your resume, cover letter, or career goals..."
          rows={3}
          style={{ flex: 1, padding: "14px", borderRadius: "14px", border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)", color: "inherit", resize: "vertical" }}
        />
        <button
          type="button"
          onClick={handleSend}
          disabled={loading || !input.trim()}
          style={{ minWidth: "130px", padding: "14px 18px", borderRadius: "14px", border: "none", background: "#6c63ff", color: "white", cursor: loading || !input.trim() ? "not-allowed" : "pointer" }}
        >
          {loading ? "Sending..." : "Send"}
        </button>
      </div>
    </div>
  );
}
