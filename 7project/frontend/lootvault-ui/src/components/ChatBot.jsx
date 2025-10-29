// components/GoogleChatbot.jsx
/*import { useState } from "react";

const API_KEY = "AQ.Ab8RN6LuAWiPBl-q7Aw-1aySHZqBQX_r8r76SqERy8W1IyQRTQ"; // For testing only, do not expose in production
const MODEL_ID = "gemini-1.5-pro";

export default function GoogleChatbot() {
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    if (!message) return;

    setLoading(true);
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_ID}:generateContent?key=${API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: message }] }],
          }),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        setReply(`Error ${res.status}: ${data.error?.message || "Unknown error"}`);
      } else {
        const botReply = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
        setReply(botReply);
      }
    } catch (err) {
      console.error(err);
      setReply("Error calling Google API");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: "1rem", border: "1px solid #ccc", marginTop: "1rem" }}>
      <h2>Test Google Chatbot</h2>
      <textarea
        rows={4}
        cols={50}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Type a message"
      />
      <br />
      <button onClick={handleSend} disabled={loading} style={{ marginTop: "0.5rem" }}>
        {loading ? "Sending..." : "Send"}
      </button>
      {reply && (
        <div style={{ marginTop: "1rem", whiteSpace: "pre-wrap" }}>
          <strong>Bot:</strong> {reply}
        </div>
      )}
    </div>
  );
}
*/
// components/OpenAIChatbotTest.jsx
// Lootv4ult@
/*
import { useState } from "react";

export default function ChatBot() {
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(false);


  const handleSend = async () => {
    if (!message) return;
    setLoading(true);

    try {
      const res = await fetch("/api/huggingface/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });

      const data = await res.json();
      setReply(data.reply);
    } catch (err) {
      console.error(err);
      setReply("Error calling Hugging Face API");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: "1rem", border: "1px solid #ccc", marginTop: "1rem" }}>
      <h2>OpenAI Chatbot Test</h2>
      <textarea
        rows={4}
        cols={50}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Type a message"
      />
      <br />
      <button onClick={handleSend} disabled={loading} style={{ marginTop: "0.5rem" }}>
        {loading ? "Sending..." : "Send"}
      </button>
      {reply && (
        <div style={{ marginTop: "1rem", whiteSpace: "pre-wrap" }}>
          <strong>Bot:</strong> {reply}
        </div>
      )}
    </div>
  );
}
*/
import { useState, useRef, useEffect } from "react";

export default function ChatBot() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [chat, setChat] = useState([]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const handleSend = async () => {
    if (!message.trim()) return;
    const userMessage = { sender: "user", text: message };
    setChat((prev) => [...prev, userMessage]);
    setMessage("");
    setLoading(true);

    try {
      const res = await fetch("/api/huggingface/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const data = await res.json();
      const botMessage = { sender: "bot", text: data.reply || "..." };
      setChat((prev) => [...prev, botMessage]);
    } catch (err) {
      console.error(err);
      setChat((prev) => [...prev, { sender: "bot", text: "Error calling API" }]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat, open]);

  const styles = {
    container: {
      position: "fixed",
      bottom: 20,
      right: 20,
      zIndex: 999,
      fontFamily: "sans-serif",
    },
    toggleButton: {
      width: 60,
      height: 60,
      borderRadius: "50%",
      backgroundColor: "#007bff",
      color: "white",
      border: "none",
      cursor: "pointer",
      fontSize: 24,
    },
    window: {
      width: 300,
      height: 400, // default height same as maxHeight before
      display: "flex",
      flexDirection: "column",
      backgroundColor: "#fff",
      border: "1px solid #ccc",
      borderRadius: 8,
      boxShadow: "0 4px 8px rgba(0,0,0,0.2)",
      overflow: "hidden",
    },
    header: {
      backgroundColor: "#007bff",
      color: "#fff",
      padding: "0.5rem",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      fontWeight: "bold",
    },
    closeBtn: {
      background: "transparent",
      border: "none",
      color: "white",
      cursor: "pointer",
      fontSize: 16,
    },
    messages: {
      flex: 1,
      padding: "0.5rem",
      overflowY: "auto",
      backgroundColor: "#f1f1f1",
      display: "flex",
      flexDirection: "column",
    },
    message: {
      marginBottom: "0.5rem",
      padding: "0.5rem",
      borderRadius: 8,
      maxWidth: "80%",
      wordWrap: "break-word",
      display: "inline-block",
    },
    userMessage: {
      backgroundColor: "#007bff",
      color: "white",
      alignSelf: "flex-end",
      textAlign: "right",
    },
    botMessage: {
      backgroundColor: "#e0e0e0",
      color: "black",
      alignSelf: "flex-start",
      textAlign: "left",
    },
    inputContainer: {
      display: "flex",
      padding: "0.5rem",
      borderTop: "1px solid #ccc",
      gap: "0.5rem",
    },
    textarea: {
      flex: 1,
      resize: "none",
      padding: "0.5rem",
      borderRadius: 4,
      border: "1px solid #ccc",
    },
    sendButton: {
      padding: "0 1rem",
      borderRadius: 4,
      border: "none",
      backgroundColor: "#007bff",
      color: "white",
      cursor: "pointer",
    },
  };

  return (
    <div style={styles.container}>
      {!open && (
        <button style={styles.toggleButton} onClick={() => setOpen(true)}>
          🤖
        </button>
      )}

      {open && (
        <div style={styles.window}>
          <div style={styles.header}>
            <span>ChatBot</span>
            <button style={styles.closeBtn} onClick={() => setOpen(false)}>
              ✖
            </button>
          </div>

          <div style={styles.messages}>
            {chat.map((m, i) => (
              <div
                key={i}
                style={{
                  ...styles.message,
                  ...(m.sender === "bot" ? styles.botMessage : styles.userMessage),
                }}
              >
                {m.text}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <div style={styles.inputContainer}>
            <textarea
              style={styles.textarea}
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type a message..."
            />
            <button style={styles.sendButton} onClick={handleSend} disabled={loading}>
              {loading ? "..." : "Send"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
