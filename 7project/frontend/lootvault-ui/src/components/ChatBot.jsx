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

    const botMessage = { sender: "bot", text: "..." };
    setChat((prev) => [...prev, userMessage, botMessage]);
    setMessage("");
    setLoading(true);

    try {
      const res = await fetch("/api/huggingface/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const data = await res.json();
      botMessage.text = data.reply;
    } catch (err) {
      console.error(err);
      botMessage.text = "An error has occurred! Please try again later.";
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
      fontFamily: "Arial, sans-serif"
    },
    content: {
      display: "flex",
      flexDirection: "column",
      height: "100%",
      backgroundColor: "#fff",
      border: "1px solid #ccc",
      boxShadow: "0 4px 8px rgba(0,0,0,0.2)",
      overflow: "hidden",
      transition: "opacity 0.3s, height 0.3s",
      borderRadius: 8,
    },
    bToggleChat: {
      width: 60,
      height: 60,
      borderRadius: "50%",
      backgroundColor: "#007bff",
      color: "white",
      border: "none",
      cursor: "pointer",
      fontSize: 24,
      position: "absolute",
      right: "50%",
      transform: "translate(50%,-50%)",
      border: "1px solid #abc",
      zIndex: 9999
    },
    window: {
      width: 300,
      maxHeight: "400px",
      minHeight: "2rem",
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
    messagescontainer: {
      flex: 1,
      padding: "0.5rem",
      backgroundColor: "#f1f1f1",
      display: "flex",
      flexDirection: "column",
      overflowY: "scroll"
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
      borderBottomRightRadius: 0
    },
    botMessage: {
      backgroundColor: "#e0e0e0",
      color: "black",
      alignSelf: "flex-start",
      textAlign: "left",
      borderBottomLeftRadius: 0,
      outline: "1px solid #bbb"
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
      fontFamily: "inherit"
    },
    sendButton: {
      padding: "0 1rem",
      borderRadius: 4,
      border: "none",
      backgroundColor: "#007bff",
      color: "white",
      cursor: "pointer",
      fontFamily: "inherit"
    },
  };

  return (
    <div style={styles.container}>
      <div style={styles.window}>
        <button style={styles.bToggleChat} onClick={() => setOpen(!open)}>
          🤖
        </button>
        <div style={{ ...styles.content, height: open ? "400px" : "0px", opacity: open ? 1 : 0 }}>
          <div style={styles.header}> ChatBot </div>
          <div style={styles.messagescontainer}>
            <div style={{ opacity: 0.7, textAlign: "center", marginLeft: "1rem", marginRight: "1rem" }}>
              <h3>Welcome!</h3>
              <p style={{ fontStyle: "italic" }}>
                Type a question to our chatbot, or click the icon again to minimize this window.
              </p>
            </div>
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
            <input
              type="text"
              style={styles.textarea}
              name="messageField"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type a message..."
              onKeyDown={(e) => { if (e.key === 'Enter') { handleSend(); e.preventDefault() } }}
            />
            <button style={styles.sendButton} onClick={handleSend} disabled={loading}>
              {loading ? "..." : "Send"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
