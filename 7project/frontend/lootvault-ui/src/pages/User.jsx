import { useContext, useEffect, useMemo, useState, useCallback } from "react";
import { AuthContext } from "../js/AuthContext";
import { Link } from "react-router-dom";
import { PriceTag } from "../components/PriceTag";

const User = () => {
	const { token } = useContext(AuthContext);
	const [loading, setLoading] = useState(true);
	const [pageError, setPageError] = useState(null);
	const [orders, setOrders] = useState([]);
	const [search, setSearch] = useState("");
	const [statusFilter, setStatusFilter] = useState("all"); // all | pending | complete | active
	const [sort, setSort] = useState({ key: "date", dir: "desc" });

	useEffect(() => {
		loadAll();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [token]);

	async function loadAll() {
		setLoading(true);
		setPageError(null);
		try {
			const res = await fetch(`/api/user/orders`, {
				headers: authHeaders(),
				credentials: "include",
			});
			if (!res.ok) throw new Error(`Failed to fetch orders: ${res.status}`);
			const data = await res.json();
			setOrders(Array.isArray(data) ? data : []);
		} catch (e) {
			console.error(e);
			setPageError(e?.message || String(e));
		} finally {
			setLoading(false);
		}
	}

	function authHeaders() {
		const h = { "Content-Type": "application/json" };
		if (token) h["Authorization"] = `Bearer ${token}`;
		return h;
	}

	const toStatusText = useCallback((s) => {
		if (typeof s === "number") {
			const map = {
				1: "Payment Received",
				2: "Payment Pending",
				3: "Shipped",
				4: "Complete",
				5: "Error / Issue",
			};
			return map[s] || `Status ${s}`;
		}
		return String(s || "Unknown");
	}, []);

	const filtered = useMemo(() => {
		const txt = (search || "").trim().toLowerCase();

		const map = {
			1: "Payment Received",
			2: "Payment Pending",
			3: "Shipped",
			4: "Complete",
			5: "Error / Issue",
		};
		const normalizeStatus = (s) => (typeof s === "number" ? map[s] || `Status ${s}` : String(s || "Unknown"));

		return (orders || []).filter((o) => {
			const statusText = normalizeStatus(o.status);

			if (statusFilter === "pending" && !/pending/i.test(statusText)) return false;
			if (statusFilter === "complete" && !/complete|received|paid|fulfilled|shipped/i.test(statusText)) return false;
			if (statusFilter === "active" && (/pending/i.test(statusText) || /complete|received|paid|fulfilled|shipped/i.test(statusText))) return false;

			if (!txt) return true;
			const idStr = String(o.id || "").toLowerCase();
			return idStr.includes(txt) || statusText.toLowerCase().includes(txt);
		});
	}, [orders, search, statusFilter]);

	const sorted = useMemo(() => {
		const arr = [...filtered];
		const mul = sort.dir === "asc" ? 1 : -1;
		const get = (o) => {
			switch (sort.key) {
				case "id":
					return String(o.id || "").toLowerCase();
				case "status":
					return toStatusText(o.status).toLowerCase();
				case "items":
					return (o.lines || []).reduce((s, l) => s + Number(l.quantity || 0), 0);
				case "total":
					return Number(o.totalAmount || 0);
				case "date":
				default:
					return new Date(o.orderReceivedTime || o.createdAt || 0).getTime() || 0;
			}
		};
		arr.sort((a, b) => {
			const av = get(a);
			const bv = get(b);
			if (av < bv) return -1 * mul;
			if (av > bv) return 1 * mul;
			return 0;
		});
		return arr;
	}, [filtered, sort, toStatusText]);

	function toggleSort(key) {
		setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));
	}
	function arrow(k) {
		if (sort.key === k) return sort.dir === "asc" ? "↑" : "↓";
		return "↕";
	}

	function itemsCount(o) {
		return (o.lines || []).reduce((s, l) => s + Number(l.quantity || 0), 0);
	}

	function formatDate(iso) {
		if (!iso) return "-";
		const d = new Date(iso);
		if (isNaN(d.getTime())) return String(iso);
		const y = d.getFullYear();
		if (y <= 1900) return "-";
		return d.toLocaleString();
	}

	function renderStatusBadge(s) {
		const st = toStatusText(s);
		if (/pending/i.test(st)) return <span style={styles.pendingBadge}>Payment Pending</span>;
		if (/complete|received|paid/i.test(st)) return <span style={styles.activeBadge}>Complete</span>;
		if (/ship/i.test(st)) return <span style={styles.shippedBadge}>Shipped</span>;
		if (/error|issue|broken/i.test(st)) return <span style={styles.expiredBadge}>Issue</span>;
		return <span style={styles.neutralBadge}>{st}</span>;
	}

	return (
		<section style={styles.container}>
			<header style={styles.headerRow}>
				<h1 style={{ margin: 0 }}>Your Orders</h1>
			</header>

			{loading && <p>Loading orders…</p>}
			{pageError && <p style={{ color: "#ef4444" }}>Error: {pageError}</p>}

			{!loading && !pageError && (
				<div style={styles.layoutOnlyLeft}>
					{/* Controls */}
					<div style={styles.controlsRow}>
						<input placeholder="Search order id or status…" style={styles.search} value={search} onChange={(e) => setSearch(e.target.value)} />

						<select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={styles.select}>
							<option value="all">All statuses</option>
							<option value="pending">Payment pending</option>
							<option value="complete">Complete</option>
							<option value="active">Other / Active</option>
						</select>

						<button style={styles.refreshInlineBtn} onClick={loadAll}>
							Refresh
						</button>
					</div>

					{/* Table */}
					<div style={styles.card}>
						<div style={styles.tableHeader}>
							<h3 style={styles.cardTitle}>Orders ({sorted.length})</h3>
						</div>
						<div style={styles.tableWrapper}>
							<table style={styles.table}>
								<thead style={styles.thead}>
									<tr>
										<th style={styles.th}>
											<button style={styles.thBtn} onClick={() => toggleSort("id")}>
												Order {arrow("id")}
											</button>
										</th>
										<th style={styles.th}>
											<button style={styles.thBtn} onClick={() => toggleSort("date")}>
												Date {arrow("date")}
											</button>
										</th>
										<th style={styles.th}>Status</th>
										<th style={styles.thRight}>
											<button style={styles.thBtn} onClick={() => toggleSort("items")}>
												Items {arrow("items")}
											</button>
										</th>
										<th style={styles.thRight}>
											<button style={styles.thBtn} onClick={() => toggleSort("total")}>
												Total {arrow("total")}
											</button>
										</th>
										<th style={styles.thRight}>Action</th>
									</tr>
								</thead>
								<tbody>
									{sorted.map((o, i) => (
										<tr key={o.id} style={i % 2 ? styles.trOdd : undefined}>
											<td style={styles.td}>
												<code style={styles.codePill}>{o.id}</code>
											</td>
											<td style={styles.td}>{formatDate(o.orderReceivedTime)}</td>
											<td style={styles.td}>{renderStatusBadge(o.status)}</td>
											<td style={styles.tdRight}>{itemsCount(o)}</td>
											<td style={styles.tdRight}>
												<PriceTag price={o.totalAmount ?? 0} currency="USD" bold={false} />
											</td>
											<td style={styles.tdRight}>
												<Link to={`/order/${encodeURIComponent(o.id)}`}>
													<button style={styles.viewBtn}>View order</button>
												</Link>
											</td>
										</tr>
									))}

									{sorted.length === 0 && (
										<tr>
											<td colSpan={6} style={{ textAlign: "center", padding: 20 }}>
												No orders match your filters.
											</td>
										</tr>
									)}
								</tbody>
							</table>
						</div>
					</div>
				</div>
			)}
		</section>
	);
};

const styles = {
	container: {
		maxWidth: 1200,
		margin: "0 auto",
		padding: 20,
		fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
	},
	headerRow: {
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
		marginBottom: 12,
	},
	layoutOnlyLeft: { display: "flex", flexDirection: "column", gap: 16 },
	controlsRow: {
		display: "flex",
		gap: 8,
		alignItems: "center",
		flexWrap: "wrap",
	},
	search: {
		padding: "8px 10px",
		borderRadius: 8,
		border: "1px solid #e5e7eb",
		minWidth: 260,
		flex: "1 1 320px",
		boxSizing: "border-box",
	},
	select: {
		padding: "8px 10px",
		borderRadius: 8,
		border: "1px solid #e5e7eb",
		boxSizing: "border-box",
	},
	refreshInlineBtn: {
		padding: "8px 12px",
		border: "1px solid #e5e7eb",
		borderRadius: 8,
		background: "#fff",
		cursor: "pointer",
		marginLeft: "auto",
		height: 38,
	},
	card: {
		background: "#fff",
		border: "1px solid #e5e7eb",
		borderRadius: 12,
		padding: 16,
	},
	cardTitle: { margin: 0, marginBottom: 8 },
	tableWrapper: {
		overflowX: "auto",
		border: "1px solid #e5e7eb",
		borderRadius: 12,
	},
	table: {
		width: "100%",
		borderCollapse: "separate",
		borderSpacing: 0,
		fontSize: 14,
		minWidth: 800,
	},
	thead: { position: "sticky", top: 0, background: "#f8fafc", zIndex: 1 },
	th: {
		textAlign: "left",
		padding: "10px 12px",
		fontWeight: 600,
		borderBottom: "1px solid #e5e7eb",
		whiteSpace: "nowrap",
	},
	thRight: {
		textAlign: "right",
		padding: "10px 12px",
		fontWeight: 600,
		borderBottom: "1px solid #e5e7eb",
		whiteSpace: "nowrap",
	},
	td: {
		padding: "10px 12px",
		borderBottom: "1px solid #f1f5f9",
		verticalAlign: "middle",
	},
	tdRight: {
		padding: "10px 12px",
		borderBottom: "1px solid #f1f5f9",
		textAlign: "right",
		verticalAlign: "middle",
		whiteSpace: "nowrap",
	},
	trOdd: { background: "#fcfdff" },
	expiredBadge: {
		display: "inline-block",
		padding: "4px 8px",
		background: "#ffebe9",
		color: "#b91c1c",
		borderRadius: 9999,
	},
	activeBadge: {
		display: "inline-block",
		padding: "4px 8px",
		background: "#ecfdf5",
		color: "#065f46",
		borderRadius: 9999,
	},
	shippedBadge: {
		display: "inline-block",
		padding: "4px 8px",
		background: "#eff6ff",
		color: "#1d4ed8",
		borderRadius: 9999,
	},
	pendingBadge: {
		display: "inline-block",
		padding: "4px 8px",
		background: "#fff7ed",
		color: "#9a3412",
		borderRadius: 9999,
	},
	neutralBadge: {
		display: "inline-block",
		padding: "4px 8px",
		background: "#f1f5f9",
		color: "#334155",
		borderRadius: 9999,
	},
	codePill: {
		display: "inline-block",
		padding: "2px 8px",
		background: "#f1f5f9",
		border: "1px solid #e2e8f0",
		borderRadius: 9999,
		fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
	},
	viewBtn: {
		padding: "6px 10px",
		borderRadius: 8,
		border: "1px solid #dbeafe",
		background: "#eff6ff",
		color: "#2563eb",
		cursor: "pointer",
		fontWeight: 500,
	},
	thBtn: {
		background: "transparent",
		border: "none",
		padding: 0,
		cursor: "pointer",
		font: "inherit",
	},
};

export default User;
