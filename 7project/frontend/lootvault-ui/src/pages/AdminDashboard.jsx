import { useState } from "react";
import { useNavigate } from "react-router-dom";

const CARDS = [
  {
    key: 0,
    title: "Products",
    desc: "Create, edit, and organize your catalog.",
    route: "/admin/products",
    color: "#6366f1",
    bg: "linear-gradient(135deg, rgba(99,102,241,0.12), rgba(99,102,241,0.04))",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M3 7l9 5 9-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M3 7v10l9 5 9-5V7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  },
  {
    key: 1,
    title: "Orders",
    desc: "Track payments, shipping, and status.",
    route: "/admin/metrics",
    color: "#10b981",
    bg: "linear-gradient(135deg, rgba(16,185,129,0.12), rgba(16,185,129,0.04))",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M3 3h18v4H3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
        <path d="M7 13h3v8H7zM14 9h3v12h-3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
      </svg>
    ),
  },
  {
    key: 2,
    title: "Campaigns",
    desc: "Run discounts and promos with ease.",
    route: "/admin/campaigns",
    color: "#f59e0b",
    bg: "linear-gradient(135deg, rgba(245,158,11,0.12), rgba(245,158,11,0.05))",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 8l8-5 8 5v8l-8 5-8-5V8z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M9 12h6M9 15h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    key: 3,
    title: "Grafana",
    desc: "View real-time system metrics and dashboards.",
    route: "/grafana",
    color: "#e879f9",
    bg: "linear-gradient(135deg, rgba(232,121,249,0.12), rgba(232,121,249,0.05))",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 2a10 10 0 1010 10A10.011 10.011 0 0012 2zm0 14a4 4 0 114-4 4.005 4.005 0 01-4 4z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M12 6v2M12 16v2M6 12H4M20 12h2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    key: 4,
    title: "Swagger",
    desc: "Explore and test API endpoints directly.",
    route: "/admin/swagger",
    color: "#3b82f6",
    bg: "linear-gradient(135deg, rgba(59,130,246,0.12), rgba(59,130,246,0.05))",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M4 4h16v16H4zM8 12h8M8 8h8M8 16h5"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
];

const AdminDashboard = () => {
  const [hovered, setHovered] = useState(null);
  const navigate = useNavigate();

  const handleClick = (route) => {
    if (route.startsWith("http") || route.startsWith("/grafana")) {
      window.open(route, "_blank", "noopener,noreferrer");
    } else {
      navigate(route);
    }
  };

  return (
    <section style={styles.container}>
      <h1 style={styles.heading}>Admin Dashboard</h1>

      <div style={styles.grid}>
        {CARDS.map((c) => {
          const isHover = hovered === c.key;
          return (
            <button
              key={c.key}
              onMouseEnter={() => setHovered(c.key)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(c.key)}
              onBlur={() => setHovered(null)}
              onClick={() => handleClick(c.route)}
              style={getCardStyle(c, isHover)}
              aria-label={c.title}
            >
              <div style={styles.iconWrap(c.color, c.bg)}>
                <span style={styles.icon(c.color)}>{c.icon}</span>
              </div>

              <div style={styles.cardBody}>
                <div style={styles.titleRow}>
                  <h3 style={styles.cardTitle}>{c.title}</h3>
                  <span style={styles.chevron(isHover ? c.color : "#9ca3af")}>›</span>
                </div>
                <p style={styles.cardDesc}>{c.desc}</p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};

const styles = {
  container: {
    maxWidth: 1100,
    margin: "0 auto",
    padding: "40px 20px 56px",
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
    background: "#f6f7fb",
    minHeight: "100vh",
  },
  heading: {
    fontSize: "clamp(24px, 3.2vw, 36px)",
    textAlign: "left",
    marginBottom: 24,
    color: "#111827",
    fontWeight: 800,
    letterSpacing: "-0.02em",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
    gap: 16,
  },
  iconWrap: (color, bg) => ({
    width: 44,
    height: 44,
    borderRadius: 12,
    display: "grid",
    placeItems: "center",
    background: bg,
    border: `1px solid ${hexToRgba(color, 0.18)}`,
    boxShadow: `inset 0 0 0 1px ${hexToRgba("#fff", 0.3)}`,
  }),
  icon: (color) => ({
    color,
    display: "grid",
    placeItems: "center",
  }),
  cardBody: { display: "grid", gap: 6, textAlign: "left", flex: 1 },
  titleRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  cardTitle: {
    margin: 0,
    fontSize: 18,
    fontWeight: 700,
    color: "#111827",
  },
  chevron: (color) => ({
    fontSize: 28,
    lineHeight: 1,
    color,
    transition: "transform .25s ease, color .25s ease",
  }),
  cardDesc: {
    margin: 0,
    color: "#6b7280",
    fontSize: 14,
  },
};

const baseCard = {
  borderRadius: 16,
  padding: 18,
  background: "#ffffff",
  border: "1px solid rgba(0,0,0,0.06)",
  boxShadow: "0 6px 20px rgba(0,0,0,0.06)",
  cursor: "pointer",
  transition: "transform .25s ease, box-shadow .25s ease, border-color .25s ease",
  display: "flex",
  alignItems: "center",
  gap: 14,
  textAlign: "left",
};

function getCardStyle(card, isHover) {
  return {
    ...baseCard,
    outline: "none",
    ...(isHover
      ? {
          transform: "translateY(-2px)",
          boxShadow: `0 10px 28px ${hexToRgba(card.color, 0.24)}`,
          borderColor: hexToRgba(card.color, 0.45),
        }
      : null),
  };
}

function hexToRgba(hex, a = 1) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export default AdminDashboard;
