import { useEffect, useMemo, useState, useContext } from "react";
import { AuthContext } from "../js/AuthContext";
import { PieChart, Pie, Cell, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts";

const AdminMetrics = () => {
	const { token } = useContext(AuthContext);

	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);
	const [buckets, setBuckets] = useState([]); // [{ status, count, totalAmount, orders: [...] }]

	const [selectedStatuses, setSelectedStatuses] = useState(new Set());
	const [search, setSearch] = useState("");
	const [selectedUserId, setSelectedUserId] = useState("");
	const [sort, setSort] = useState({ key: "date", dir: "desc" }); // id | user | status | total | date
	const [selectedProduct, setSelectedProduct] = useState("");

	const COLORS = ["#2563eb", "#16a34a", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#84cc16", "#fb7185"];

	const STATUS_NAMES = {
		0: "CartLike",
		1: "PaymentReceived",
		2: "PaymentPending",
		3: "Shipped",
		4: "Complete",
		5: "Broken",
	};

	const statusLabel = (s) => {
		if (s === null || s === undefined) return "Unknown";
		if (typeof s === "string") return s;
		return STATUS_NAMES[s] ?? `Status ${s}`;
	};

	const fetchOverview = async () => {
		setLoading(true);
		setError(null);
		try {
			const res = await fetch("/api/admin/orders/overview", {
				headers: {
					Authorization: `Bearer ${token}`,
				},
				credentials: "include",
			});
			if (!res.ok) {
				const text = await res.text();
				throw new Error(`${res.status}: ${text}`);
			}
			const data = await res.json();

			const normalized = (data || []).map((b) => ({
				...b,
				__label: statusLabel(b.status),
				count: typeof b.count === "string" ? parseInt(b.count, 10) : b.count,
				totalAmount: typeof b.totalAmount === "string" ? parseFloat(b.totalAmount) : b.totalAmount,
				orders: (b.orders || []).map((o) => ({
					...o,
					totalAmount: typeof o.totalAmount === "string" ? parseFloat(o.totalAmount) : o.totalAmount,
				})),
			}));

			setBuckets(normalized);
			setSelectedStatuses(new Set(normalized.map((b) => b.__label)));
		} catch (e) {
			console.error(e);
			setError(e.message || "Failed to load metrics");
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		fetchOverview();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [token]);

	const allStatusLabels = useMemo(() => buckets.map((b) => b.__label), [buckets]);

	const filteredBuckets = useMemo(() => {
		if (!selectedStatuses || selectedStatuses.size === 0) return [];
		return buckets.filter((b) => selectedStatuses.has(b.__label));
	}, [buckets, selectedStatuses]);

	const flatFilteredOrders = useMemo(() => {
		const text = search.trim().toLowerCase();

		const orders = filteredBuckets.flatMap((b) => (b.orders || []).map((o) => ({ ...o, __status: b.__label })));
		const byUser = selectedUserId ? orders.filter((o) => (o.userId || "") === selectedUserId) : orders;
		const byProduct = selectedProduct ? byUser.filter((o) => (o.lines || []).some((l) => (l.productName || "") === selectedProduct)) : byUser;


		const nonEmpty = byProduct.filter((o) => {
			const totalItems = (o.lines || []).reduce((sum, l) => sum + (Number(l.quantity) || 0), 0);
			const total = Number(o.totalAmount) || 0;
			return totalItems > 0 && total > 0;
		});


		if (!text) return nonEmpty;
		return nonEmpty.filter((o) => {
			const inId = (o.id || "").toString().toLowerCase().includes(text);
			const inLines = (o.lines || []).some((l) => (l.productName || "").toLowerCase().includes(text));
			const inUser = (o.userId || "").toString().toLowerCase().includes(text);
			return inId || inLines || inUser;
		});
	}, [filteredBuckets, search, selectedUserId, selectedProduct]);

	const sortedOrders = useMemo(() => {
		const arr = [...flatFilteredOrders];
		const { key, dir } = sort;
		const mul = dir === "asc" ? 1 : -1;

		const get = (o) => {
			switch (key) {
				case "id":
					return (o.id || "").toString();
				case "user":
					return (o.userId || "").toString();
				case "status":
					return (o.__status || "").toString();
				case "total":
					return Number(o.totalAmount) || 0;
				case "date":
				default:
					return new Date(o.orderReceivedTime ?? o.createdAt).getTime() || 0;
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
	}, [flatFilteredOrders, sort]);

	const groupedMetrics = useMemo(() => {
		const map = new Map(); // status -> { name, value (count), totalAmount }
		for (const o of flatFilteredOrders) {
			const k = o.__status || "Unknown";
			if (!map.has(k)) map.set(k, { name: k, value: 0, totalAmount: 0 });
			const entry = map.get(k);
			entry.value += 1;
			entry.totalAmount += Number(o.totalAmount) || 0;
		}
		return Array.from(map.values());
	}, [flatFilteredOrders]);

	const toggleSort = (key) => setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));

	const arrow = (k) => (sort.key === k ? (sort.dir === "asc" ? "↑" : "↓") : "↕");

	const pieData = groupedMetrics;
	const barData = groupedMetrics;

	const toggleStatus = (label) => {
		setSelectedStatuses((prev) => {
			const next = new Set(prev);
			if (next.has(label)) next.delete(label);
			else next.add(label);
			return next;
		});

		if (selectedStatuses.size === 1) {
			setSelectedStatuses(new Set(allStatusLabels));
		}
	};

	const toggleUserFilter = (uid) => {
		setSelectedUserId((prev) => (prev === uid ? "" : uid));
	};

	const toggleStatusBadge = (label) => {
		setSelectedStatuses((prev) => {
			if (prev.size === 1 && prev.has(label)) {
				return new Set(allStatusLabels);
			}
			return new Set([label]);
		});
	};

	const toggleProductFilter = (name) => {
		if (!name) return;
		setSelectedProduct((prev) => (prev === name ? "" : name));
	};

	const clearProduct = () => setSelectedProduct("");

	const allSelected = allStatusLabels.length > 0 && selectedStatuses.size === allStatusLabels.length;

	const setAll = (checked) => {
		if (checked) setSelectedStatuses(new Set(allStatusLabels));
		else setSelectedStatuses(new Set());
	};

	const clearUser = () => setSelectedUserId("");

	return (
		<section style={styles.container}>
			<header style={styles.headerRow}>
				<h1 style={{ margin: 0 }}>Admin - Metrics</h1>
				<div style={styles.actionsRow}>
					<button style={styles.refreshBtn} onClick={fetchOverview}>
						Refresh
					</button>
				</div>
			</header>

			{loading && <p>Loading metrics…</p>}
			{error && <p style={{ color: "#ef4444" }}>Failed to load: {error}</p>}

			{!loading && !error && (
				<>
					<div style={styles.filtersStack}>
						<div style={styles.filterRow}>
							<input style={styles.search} placeholder="Search by order ID, product or user…" value={search} onChange={(e) => setSearch(e.target.value)} />
						</div>

						<div style={styles.statusControls}>
							<label style={styles.checkboxLabel}>
								<input type="checkbox" checked={allSelected} onChange={(e) => setAll(e.target.checked)} />
								<span> Select All</span>
							</label>

							<div style={styles.statusChips}>
								{allStatusLabels.map((label, idx) => (
									<label key={idx} style={styles.checkboxLabel}>
										<input type="checkbox" checked={selectedStatuses.has(label)} onChange={() => toggleStatus(label)} />
										<span> {label}</span>
									</label>
								))}
							</div>
						</div>

						<div style={styles.pillRow}>
							{selectedUserId && (
								<span style={styles.userPill}>
									User: <strong style={{ margin: "0 6px" }}>{selectedUserId}</strong>
									<button style={styles.pillBtn} onClick={clearUser} title="Clear user filter">
										✕
									</button>
								</span>
							)}

							{selectedProduct && (
								<span style={styles.userPill}>
									Product: <strong style={{ margin: "0 6px" }}>{selectedProduct}</strong>
									<button style={styles.pillBtn} onClick={clearProduct} title="Clear product filter">
										✕
									</button>
								</span>
							)}

							{!allSelected && selectedStatuses.size > 0 && (
								<>
									{Array.from(selectedStatuses).map((label) => (
										<span key={label} style={styles.userPill}>
											Status: <strong style={{ margin: "0 6px" }}>{label}</strong>
											<button style={styles.pillBtn} onClick={() => toggleStatus(label)} title={`Remove ${label} filter`}>
												✕
											</button>
										</span>
									))}
								</>
							)}
						</div>
					</div>

					<div style={styles.chartGrid}>
						<div style={styles.card}>
							<h3 style={styles.cardTitle}>Orders by Status</h3>
							<ResponsiveContainer width="100%" height={300}>
								<PieChart>
									<Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
										{pieData.map((entry, index) => (
											<Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
										))}
									</Pie>
									<Tooltip />
									<Legend />
								</PieChart>
							</ResponsiveContainer>
						</div>

						<div style={styles.card}>
							<h3 style={styles.cardTitle}>Total Amount by Status</h3>
							<ResponsiveContainer width="100%" height={300}>
								<BarChart data={barData}>
									<CartesianGrid strokeDasharray="3 3" />
									<XAxis dataKey="name" />
									<YAxis />
									<Tooltip />
									<Legend />
									<Bar dataKey="totalAmount" name="Total Amount">
										{barData.map((entry, index) => (
											<Cell key={`bar-${index}`} fill={COLORS[index % COLORS.length]} />
										))}
									</Bar>
								</BarChart>
							</ResponsiveContainer>
						</div>
					</div>

					<div style={styles.card}>
						<div style={styles.tableHeader}>
							<h3 style={styles.cardTitle}>Orders</h3>
							<div style={styles.tableMeta}>
								<span>{sortedOrders.length} orders</span>
							</div>
						</div>
						<div style={styles.tableWrapper}>
							<table style={styles.table}>
								<thead style={styles.thead}>
									<tr>
										<th style={styles.th}>
											<button style={styles.thBtn} onClick={() => toggleSort("id")}>
												Order ID {arrow("id")}
											</button>
										</th>
										<th style={styles.th}>
											<button style={styles.thBtn} onClick={() => toggleSort("user")}>
												User {arrow("user")}
											</button>
										</th>
										<th style={styles.th}>
											<button style={styles.thBtn} onClick={() => toggleSort("status")}>
												Status {arrow("status")}
											</button>
										</th>
										<th style={styles.thRight}>
											<button style={styles.thBtn} onClick={() => toggleSort("total")}>
												Total {arrow("total")}
											</button>
										</th>
										<th style={styles.th}>Items</th>
										<th style={styles.th}>
											<button style={styles.thBtn} onClick={() => toggleSort("date")}>
												Received/Created {arrow("date")}
											</button>
										</th>
									</tr>
								</thead>
								<tbody>
									{sortedOrders.map((o, idx) => {
										const uid = o.userId;
										return (
											<tr key={idx} style={idx % 2 ? styles.trOdd : undefined}>
												<td style={{ ...styles.td, ...styles.mono }}>{o.id}</td>
												<td style={styles.td}>
													{uid ? (
														<button onClick={() => toggleUserFilter(uid)} style={styles.linkBtn} title="Filter by this user">
															{uid}
														</button>
													) : (
														<span style={{ opacity: 0.6 }}>—</span>
													)}
												</td>
												<td style={styles.td}>
													<button onClick={() => toggleStatusBadge(o.__status)} style={{ ...styles.statusBadgeBtn, ...statusToStyle(o.__status) }} title={`Filter by status: ${o.__status}`}>
														{o.__status}
													</button>
												</td>
												<td style={{ ...styles.tdRight, whiteSpace: "nowrap" }}>{formatCurrency(o.totalAmount)}</td>
												<td style={styles.td}>
													{(o.lines || []).map((l, i) => {
														const label = `${l.quantity}× ${l.productName}`;
														return (
															<span key={i}>
																{i > 0 && ", "}
																<button onClick={() => toggleProductFilter(l.productName)} style={styles.linkBtn} title="Filter by this product">
																	{label}
																</button>
															</span>
														);
													})}
												</td>
												<td style={styles.td}>{formatDateTime(o.orderReceivedTime ?? o.createdAt)}</td>
											</tr>
										);
									})}
									{flatFilteredOrders.length === 0 && (
										<tr>
											<td colSpan={6} style={{ textAlign: "center", padding: 16 }}>
												No orders match your filters.
											</td>
										</tr>
									)}
								</tbody>
							</table>
						</div>
						{!selectedUserId && <p style={styles.tableHint}>Tip: click a User ID to filter by that user.</p>}
						{!selectedProduct && <p style={styles.tableHint}>Tip: click a product name to filter by that product.</p>}
						<p style={styles.tableHint}>Tip: click a Status badge to filter by that status.</p>
					</div>
				</>
			)}
		</section>
	);
};

function formatCurrency(v) {
	if (v === null || v === undefined || isNaN(v)) return "-";
	try {
		return new Intl.NumberFormat(undefined, {
			style: "currency",
			currency: "USD",
			maximumFractionDigits: 2,
		}).format(v);
	} catch {
		return v.toFixed ? v.toFixed(2) : String(v);
	}
}

function formatDateTime(dt) {
	if (!dt) return "-";
	const d = typeof dt === "string" ? new Date(dt) : dt;
	if (Number.isNaN(d.getTime())) return String(dt);
	return d.toLocaleString();
}

function statusToStyle(label) {
	const base = {
		display: "inline-block",
		padding: "2px 8px",
		borderRadius: 9999,
		fontSize: 12,
		border: "1px solid rgba(0,0,0,0.06)",
	};
	const map = {
		CartLike: { background: "#eff6ff" },
		PaymentReceived: { background: "#ecfdf5" },
		PaymentPending: { background: "#fff7ed" },
		Shipped: { background: "#f0f9ff" },
		Complete: { background: "#f0fdf4" },
		Broken: { background: "#fef2f2" },
	};
	return { ...base, ...(map[label] || {}) };
}

const styles = {
	container: {
		maxWidth: 1100,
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
	actionsRow: { display: "flex", gap: 8 },
	refreshBtn: {
		padding: "8px 12px",
		border: "1px solid #e5e7eb",
		borderRadius: 8,
		background: "#fff",
		cursor: "pointer",
	},
	filters: {
		display: "flex",
		flexWrap: "wrap",
		gap: 16,
		alignItems: "center",
		marginBottom: 16,
	},
	filtersStack: {
		display: "grid",
		gap: 10,
		marginBottom: 16,
	},

	filterRow: {
		display: "flex",
		gap: 12,
		alignItems: "center",
		flexWrap: "wrap",
	},

	pillRow: {
		display: "flex",
		gap: 8,
		flexWrap: "wrap",
		alignItems: "center",
		minHeight: 32,
	},

	statusControls: {
		display: "flex",
		gap: 16,
		alignItems: "center",
		flexWrap: "wrap",
	},

	filterGroup: { display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" },
	checkboxLabel: { display: "inline-flex", alignItems: "center", gap: 6, fontSize: 14 },
	statusChips: { display: "flex", gap: 12, flexWrap: "wrap" },
	search: {
		padding: "8px 10px",
		borderRadius: 8,
		border: "1px solid #e5e7eb",
		minWidth: 260,
	},
	userPill: {
		display: "inline-flex",
		alignItems: "center",
		gap: 6,
		border: "1px solid #e5e7eb",
		background: "#f8fafc",
		borderRadius: 9999,
		padding: "6px 10px",
	},
	pillBtn: {
		border: "none",
		background: "transparent",
		cursor: "pointer",
		fontSize: 14,
		lineHeight: 1,
	},
	pillClearBtn: {
		border: "1px solid #e5e7eb",
		background: "#fff",
		borderRadius: 9999,
		padding: "6px 10px",
		cursor: "pointer",
		fontSize: 12,
	},
	chartGrid: {
		display: "grid",
		gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
		gap: 16,
		marginBottom: 16,
	},
	card: {
		background: "#fff",
		border: "1px solid #e5e7eb",
		borderRadius: 12,
		padding: 16,
	},
	cardTitle: { margin: 0, marginBottom: 12 },
	tableHeader: {
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
		marginBottom: 8,
	},
	tableMeta: { fontSize: 12, color: "#6b7280" },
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
	},
	thead: {
		position: "sticky",
		top: 0,
		background: "#f8fafc",
		zIndex: 1,
	},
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
		verticalAlign: "top",
	},
	tdRight: {
		padding: "10px 12px",
		borderBottom: "1px solid #f1f5f9",
		textAlign: "right",
	},
	trOdd: { background: "#fcfdff" },
	mono: {
		fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
	},
	linkBtn: {
		border: "none",
		background: "transparent",
		padding: 0,
		color: "#2563eb",
		cursor: "pointer",
		textDecoration: "underline",
		font: "inherit",
	},
	thBtn: {
		background: "transparent",
		border: "none",
		padding: 0,
		cursor: "pointer",
		font: "inherit",
	},
	statusBadge: {
		display: "inline-block",
		padding: "2px 8px",
		borderRadius: 9999,
		fontSize: 12,
	},
	statusBadgeBtn: {
		border: "none",
		background: "transparent",
		padding: 0,
		cursor: "pointer",
		font: "inherit",
	},
	tableHint: { fontSize: 12, color: "#6b7280", marginTop: 8 },
};

export default AdminMetrics;
