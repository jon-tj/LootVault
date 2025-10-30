import React, { useEffect, useMemo, useRef, useState, useContext } from "react";
import { AuthContext } from "../js/AuthContext";

export const CATEGORY_NAMES = ["Unknown", "Games", "Accessories", "Consoles", "Merch", "Buffs"];
export const STATUS_NAMES = {
  0: "CartLike",
  1: "PaymentReceived",
  2: "PaymentPending",
  3: "Shipped",
  4: "Complete",
  5: "Broken",
};
export const CHART_COLORS = [
  "#2563eb",
  "#16a34a",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#06b6d4",
  "#84cc16",
  "#fb7185",
];

export const toCategoryId = (catg) => {
  if (catg == null) return "";
  if (typeof catg === "number") return String(catg);
  const s = String(catg).trim();
  if (!isNaN(Number(s))) return s;
  const idx = CATEGORY_NAMES.findIndex((n) => n.toLowerCase() === s.toLowerCase());
  return idx >= 0 ? String(idx) : "";
};

export const statusLabel = (s) => {
  if (s === null || s === undefined) return "Unknown";
  if (typeof s === "string") return s;
  return STATUS_NAMES[s] ?? `Status ${s}`;
};

export function formatCurrency(v, currency = "USD") {
  if (v === null || v === undefined || isNaN(v)) return "-";
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(Number(v));
  } catch {
    return Number(v).toFixed ? Number(v).toFixed(2) : String(v);
  }
}

export function formatDateTime(dt) {
  if (!dt) return "-";
  const d = typeof dt === "string" ? new Date(dt) : dt;
  if (Number.isNaN(d.getTime())) return String(dt);
  return d.toLocaleString();
}

export function formatDate(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  const y = d.getFullYear();
  if (y <= 1900) return "-";
  return d.toLocaleDateString();
}

export function slugify(text) {
  if (!text) return "";
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/['"`]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function useAuthHeaders() {
  const { token } = useContext(AuthContext);
  return useMemo(() => {
    const h = {};
    if (token) h["Authorization"] = `Bearer ${token}`;
    return h;
  }, [token]);
}

export async function authFetch(path, { headers, withCreds = true, ...rest } = {}, extraHeaders) {
  // extraHeaders is useful when you call from non-hook contexts
  const h = { ...(headers || {}), ...(extraHeaders || {}) };
  return fetch(path, {
    credentials: withCreds ? "include" : "same-origin",
    headers: h,
    ...rest,
  });
}

export function useIntersectionLazy({ enabled, onHit }) {
  const sentinelRef = useRef(null);
  const observerRef = useRef(null);

  useEffect(() => {
    if (!enabled) return;
    const el = sentinelRef.current;
    if (!el) return;
    observerRef.current?.disconnect?.();
    observerRef.current = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) onHit?.();
    });
    observerRef.current.observe(el);
    return () => observerRef.current?.disconnect?.();
  }, [enabled, onHit]);

  return { sentinelRef };
}

export function usePagination({ items, pageSize = 12, lazy = false, pageExternal }) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const clampedPage = Math.min(pageExternal ?? page, totalPages);
  const sliceEnd = lazy ? clampedPage * pageSize : clampedPage * pageSize;
  const sliceStart = lazy ? 0 : (clampedPage - 1) * pageSize;
  const paged = items.slice(sliceStart, sliceEnd);
  const hasMore = lazy && paged.length < items.length;
  return { page: clampedPage, setPage, totalPages, paged, hasMore };
}

export const ui = {
  container: { maxWidth: 1200, margin: "0 auto", padding: 20, fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif" },
  headerRow: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  select: { padding: "8px 10px", borderRadius: 8, border: "1px solid #e5e7eb" },
  input: { padding: "8px 10px", borderRadius: 8, border: "1px solid #e5e7eb" },
  button: { padding: "8px 12px", borderRadius: 8, border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer" },
  badge: {
    base: { display: "inline-block", padding: "2px 8px", borderRadius: 9999, fontSize: 12, border: "1px solid rgba(0,0,0,0.06)" },
    map: {
      CartLike: { background: "#eff6ff" },
      PaymentReceived: { background: "#ecfdf5" },
      PaymentPending: { background: "#fff7ed" },
      Shipped: { background: "#f0f9ff" },
      Complete: { background: "#f0fdf4" },
      Broken: { background: "#fef2f2" },
    },
  },
};

export function StatusBadge({ label, onClick }) {
  const style = { ...ui.badge.base, ...(ui.badge.map[label] || {}) };
  if (!onClick) return <span style={style}>{label}</span>;
  return (
    <button onClick={onClick} style={{ ...style, border: "none", background: style.background, cursor: "pointer", font: "inherit" }}>
      {label}
    </button>
  );
}

export function RefreshButton({ onClick, children = "Refresh" }) {
  return (
    <button style={ui.button} onClick={onClick} type="button">
      {children}
    </button>
  );
}

export function SearchInput({ value, onChange, placeholder = "Search…" }) {
  return (
    <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} style={{ ...ui.input, minWidth: 260 }} />
  );
}

export function PageControls({ page, totalPages, onPrev, onNext }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 8 }}>
      <button style={ui.button} disabled={page <= 1} onClick={onPrev}>Prev</button>
      <span style={{ padding: "0 8px" }}>Page {page} / {totalPages}</span>
      <button style={ui.button} disabled={page >= totalPages} onClick={onNext}>Next</button>
    </div>
  );
}

export function normalizeProduct(p) {
  const idString = toCategoryId(p.category);
  const name = typeof p.category === "number" ? CATEGORY_NAMES[p.category] || String(p.category) : String(p.category ?? "");
  return {
    ...p,
    category: idString,
    _categoryId: idString,
    _categoryName: name,
  };
}

export function normalizeBuckets(rawBuckets) {
  const arr = (rawBuckets || []).map((b) => ({
    ...b,
    __label: statusLabel(b.status),
    count: typeof b.count === "string" ? parseInt(b.count, 10) : b.count,
    totalAmount: typeof b.totalAmount === "string" ? parseFloat(b.totalAmount) : b.totalAmount,
    orders: (b.orders || []).map((o) => ({
      ...o,
      totalAmount: typeof o.totalAmount === "string" ? parseFloat(o.totalAmount) : o.totalAmount,
    })),
  }));
  return arr;
}

export function useSort(initial = { key: "date", dir: "desc" }) {
  const [sort, setSort] = useState(initial);
  const toggleSort = (key) => setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));
  const arrow = (k) => (sort.key === k ? (sort.dir === "asc" ? "↑" : "↓") : "↕");
  return { sort, setSort, toggleSort, arrow };
}

export function openProductInNewTab({ id, name, slug }) {
  const s = slug || (name ? slugify(name) : null);
  const path = s ? `/product/${s}` : `/products/${id}`;
  window.open(path, "_blank", "noopener,noreferrer");
}

export function ControlBar({ search, setSearch, children, onRefresh }) {
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <SearchInput value={search} onChange={setSearch} />
      {children}
      {onRefresh && <RefreshButton onClick={onRefresh} />}
    </div>
  );
}

export const shell = {
  Section({ title, right, children }) {
    return (
      <section style={ui.container}>
        <header style={ui.headerRow}>
          <h1 style={{ margin: 0 }}>{title}</h1>
          {right}
        </header>
        {children}
      </section>
    );
  },
};
