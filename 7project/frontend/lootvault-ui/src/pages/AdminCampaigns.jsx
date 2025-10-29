import React, { useEffect, useMemo, useState, useContext, useCallback } from "react";
import { AuthContext } from "../js/AuthContext";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";

const AdminCampaigns = () => {
	const { token } = useContext(AuthContext);

	const [loading, setLoading] = useState(true);
	const [pageError, setPageError] = useState(null);
	const [formError, setFormError] = useState(null);
	const [campaigns, setCampaigns] = useState([]);

	const [search, setSearch] = useState("");
	const [categoryFilter, setCategoryFilter] = useState("");
	const [showExpired, setShowExpired] = useState("all"); // all | only | active
	const [sort, setSort] = useState({ key: "validUntil", dir: "asc" });

	const [products, setProducts] = useState([]);
	const [productId, setProductId] = useState("");
	const [method, setMethod] = useState("Amount"); // Percent | Amount | FixedPrice
	const [value, setValue] = useState("");
	const [validFrom, setValidFrom] = useState(() => new Date().toISOString().slice(0, 10));
	const [validUntil, setValidUntil] = useState(() => new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().slice(0, 10));
	const [creating, setCreating] = useState(false);

	const COLORS = ["#2563eb", "#16a34a", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"];

	useEffect(() => {
		loadAll();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [token]);

	async function loadAll() {
		setLoading(true);
		setPageError(null);
		try {
			const [cRes, pRes] = await Promise.all([fetch(`/api/admin/campaigns`, { headers: authHeaders(), credentials: "include" }), fetch(`/api/products`, { headers: authHeaders(), credentials: "include" })]);

			if (!cRes.ok) throw new Error(`Failed to fetch campaigns: ${cRes.status}`);
			if (!pRes.ok) console.warn(`Failed to fetch products: ${pRes.status}`);

			const cJson = await cRes.json();
			const pJson = pRes.ok ? await pRes.json() : [];

			const normalized = (cJson || []).map((c) => ({
				...c,
				isExpired: !!c.isExpired || (c.validUntil && new Date(c.validUntil) < new Date()),
			}));

			setCampaigns(normalized);
			setProducts(pJson || []);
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

	// quick access maps
	const productById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

	const normalizeMethod = useCallback((m) => {
		if (typeof m === "number") {
			return m === 0 ? "Percent" : m === 1 ? "Amount" : "FixedPrice";
		}
		return m;
	}, []);

	const computeDiscounted = useCallback((base, method, value) => {
		const mm = normalizeMethod(method);
		const v = Number(value || 0);
		const b = Number(base || 0);
		if (mm === "Percent") return Math.max(0, b * (1 - v / 100));
		if (mm === "Amount") return Math.max(0, b - v);
		if (mm === "FixedPrice") return Math.max(0, v);
		return b;
	}, [normalizeMethod]);

	// filters
	const categories = useMemo(() => {
		const set = new Set();
		for (const c of campaigns) if (c.category) set.add(c.category);
		return Array.from(set).sort();
	}, [campaigns]);

	const filtered = useMemo(() => {
		const txt = (search || "").trim().toLowerCase();

		return campaigns.filter((c) => {
			if (categoryFilter && c.category !== categoryFilter) return false;
			if (showExpired === "only" && !c.isExpired) return false;
			if (showExpired === "active" && c.isExpired) return false;

			if (!txt) return true;
			const inName = (c.productName || "").toLowerCase().includes(txt);
			const inDesc = (c.description || "").toLowerCase().includes(txt);
			const inCategory = (c.category || "").toLowerCase().includes(txt);
			return inName || inDesc || inCategory;
		});
	}, [campaigns, search, categoryFilter, showExpired]);

	const sorted = useMemo(() => {
		const arr = [...filtered];
		const mul = sort.dir === "asc" ? 1 : -1;
		const get = (c) => {
			const base = productById.get(c.productId)?.price ?? 0;
			const discounted = computeDiscounted(base, c.method, c.value);
			const discountAmt = Number(base || 0) - Number(discounted || 0);

			switch (sort.key) {
				case "name":
					return (c.productName || "").toLowerCase();
				case "original":
					return Number(base || 0);
				case "discounted": // <-- new explicit key for discounted price
					return Number(discounted || 0);
				case "discount": // <-- discount amount
					return Number(discountAmt || 0);
				case "validFrom":
					return new Date(c.validFrom || 0).getTime() || 0;
				case "validUntil":
				default:
					return new Date(c.validUntil || 0).getTime() || 0;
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
	}, [filtered, sort, productById, computeDiscounted]);

	const summary = useMemo(() => {
		const total = campaigns.length;
		const expired = campaigns.filter((c) => c.isExpired).length;
		const active = total - expired;

		const byCategory = campaigns.reduce((acc, c) => {
			const key = c.category || "(none)";
			acc[key] = (acc[key] || 0) + 1;
			return acc;
		}, {});

		return { total, expired, active, byCategory };
	}, [campaigns]);

	const pieData = useMemo(
		() => [
			{ name: "Active", value: summary.active },
			{ name: "Expired", value: summary.expired },
		],
		[summary]
	);

	const barData = useMemo(() => Object.entries(summary.byCategory || {}).map(([k, v]) => ({ name: k, value: v })), [summary]);

	async function handleCreate(e) {
		e.preventDefault();
		setFormError(null);

		if (!productId) return setFormError("Choose a product");
		if (!value) return setFormError("Enter a value");
		if (new Date(validFrom) > new Date(validUntil)) return setFormError("Valid from must be before valid until");

		const body = {
			productId: Number(productId),
			method, // "Percent" | "Amount" | "FixedPrice"
			value: Number(value),
			validFrom: new Date(validFrom).toISOString(),
			validUntil: new Date(validUntil).toISOString(),
		};

		setCreating(true);
		try {
			const res = await fetch(`/api/admin/campaigns`, {
				method: "POST",
				headers: authHeaders(),
				credentials: "include",
				body: JSON.stringify(body),
			});
			if (!res.ok) {
				let msg = `${res.status}`;
				try {
					const data = await res.json();
					if (data?.error) msg = data.error;
				} catch {}
				throw new Error(msg);
			}
			const created = await res.json();
			setCampaigns((p) => [created, ...p]);

			// reset
			setProductId("");
			setMethod("Amount");
			setValue("");
			setFormError(null);
		} catch (e) {
			console.error(e);
			setFormError(e?.message || String(e));
		} finally {
			setCreating(false);
		}
	}

	async function handleDelete(id) {
		setFormError(null);
		if (!window.confirm("Delete campaign?")) return;
		try {
			const res = await fetch(`/api/admin/campaigns/${id}`, {
				method: "DELETE",
				headers: authHeaders(),
				credentials: "include",
			});
			if (!res.ok) throw new Error(`Delete failed: ${res.status}`);
			setCampaigns((p) => p.filter((c) => c.id !== id));
		} catch (e) {
			console.error(e);
			setFormError(e?.message || String(e));
		}
	}

	function toggleSort(key) {
		setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));
	}

	function arrow(k) {
		if (sort.key === k) return sort.dir === "asc" ? "↑" : "↓";
		return "↕";
	}

	function formatDate(iso) {
		if (!iso) return "-";
		const d = new Date(iso);
		if (isNaN(d.getTime())) return String(iso);
		const y = d.getFullYear();
		if (y <= 1900) return "-";
		return d.toLocaleDateString();
	}

	const currency = useMemo(() => new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }), []);

	function formatMoney(n) {
		return currency.format(Number(n || 0));
	}

	function formatDiscountDisplay({ method, value }, base, discounted) {
		const mm = normalizeMethod(method);
		if (mm === "Percent") return `${Number(value || 0)}%`;
		if (mm === "Amount") return `${formatMoney(Number(base || 0) - Number(discounted || 0))} off`;
		if (mm === "FixedPrice") return `to ${formatMoney(discounted)}`;
		return "-";
	}

	function slugify(text) {
		if (!text) return "";
		return String(text)
			.toLowerCase()
			.trim()
			.replace(/['"`]/g, "")
			.replace(/[^a-z0-9]+/g, "-")
			.replace(/^-+|-+$/g, "");
	}

	function openProduct(c) {
		const id = c.productId ?? c.id ?? productId;
		const slug = c.productSlug ?? (c.productName ? slugify(c.productName) : null);
		const path = slug ? `/product/${slug}` : `/products/${id}`;
		window.open(path, "_blank", "noopener,noreferrer");
	}

	return (
		<section style={styles.container}>
			<header style={styles.headerRow}>
				<h1 style={{ margin: 0 }}>Campaigns — Admin</h1>
			</header>

			{loading && <p>Loading campaigns…</p>}
			{pageError && <p style={{ color: "#ef4444" }}>Error: {pageError}</p>}

			{!loading && !pageError && (
				<div style={styles.layout}>
					<div style={styles.leftCol}>
						<div style={styles.controlsRow}>
							<input placeholder="Search product, description or category…" style={styles.search} value={search} onChange={(e) => setSearch(e.target.value)} />

							<select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} style={styles.select}>
								<option value="">All categories</option>
								{categories.map((c) => (
									<option key={c} value={c}>
										{c}
									</option>
								))}
							</select>

							<select value={showExpired} onChange={(e) => setShowExpired(e.target.value)} style={styles.select}>
								<option value="all">All</option>
								<option value="active">Only active</option>
								<option value="only">Only expired</option>
							</select>

							<button style={styles.refreshInlineBtn} onClick={loadAll}>
								Refresh
							</button>
						</div>

						<div style={styles.chartsRow}>
							<div style={styles.card}>
								<h3 style={styles.cardTitle}>Active vs Expired</h3>
								<ResponsiveContainer width="100%" height={220}>
									<PieChart>
										<Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label>
											{pieData.map((entry, idx) => (
												<Cell key={idx} fill={COLORS[idx % COLORS.length]} />
											))}
										</Pie>
										<Tooltip />
										<Legend />
									</PieChart>
								</ResponsiveContainer>
							</div>

							<div style={styles.card}>
								<h3 style={styles.cardTitle}>By Category</h3>
								<ResponsiveContainer width="100%" height={220}>
									<BarChart data={barData}>
										<CartesianGrid strokeDasharray="3 3" />
										<XAxis dataKey="name" />
										<YAxis />
										<Tooltip />
										<Bar dataKey="value">
											{barData.map((entry, idx) => (
												<Cell key={idx} fill={COLORS[idx % COLORS.length]} />
											))}
										</Bar>
									</BarChart>
								</ResponsiveContainer>
							</div>
						</div>

						<div style={styles.card}>
							<div style={styles.tableHeader}>
								<h3 style={styles.cardTitle}>Campaigns ({sorted.length})</h3>
							</div>

							<div style={styles.tableWrapper}>
								<table style={styles.table}>
									<thead style={styles.thead}>
										<tr>
											<th style={styles.th}>
												<button style={styles.thBtn} onClick={() => toggleSort("name")}>
													Product {arrow("name")}
												</button>
											</th>
											<th style={styles.th}>Category</th>
											<th style={styles.th}>Method</th>
											<th style={styles.thRight}>
												<button style={styles.thBtn} onClick={() => toggleSort("original")}>
													Original {arrow("original")}
												</button>
											</th>
											<th style={styles.thRight}>
												<button style={styles.thBtn} onClick={() => toggleSort("discount")}>
													Discount {arrow("discount")}
												</button>
											</th>
											<th style={styles.thRight}>
												<button style={styles.thBtn} onClick={() => toggleSort("discounted")}>
													Discounted {arrow("discounted")}
												</button>
											</th>
											<th style={styles.th}>Valid from</th>
											<th style={styles.th}>Valid until</th>
											<th style={styles.th}>Status</th>
											<th style={styles.thRight}>Actions</th>
										</tr>
									</thead>

									<tbody>
										{sorted.map((c, i) => {
											const base = productById.get(c.productId)?.price ?? 0;
											const discounted = computeDiscounted(base, c.method, c.value);

											return (
												<tr key={c.id} style={i % 2 ? styles.trOdd : undefined}>
													<td style={styles.td}>{c.productName}</td>
													<td style={styles.td}>{c.category}</td>
													<td style={styles.td}>{normalizeMethod(c.method)}</td>
													<td style={{ ...styles.tdRight }}>{formatMoney(base)}</td>
													<td style={{ ...styles.tdRight }}>{formatDiscountDisplay(c, base, discounted)}</td>
													<td style={{ ...styles.tdRight }}>{formatMoney(discounted)}</td>
													<td style={styles.td}>{formatDate(c.validFrom)}</td>
													<td style={styles.td}>{formatDate(c.validUntil)}</td>
													<td style={styles.td}>{c.isExpired ? <span style={styles.expiredBadge}>Expired</span> : <span style={styles.activeBadge}>Active</span>}</td>
													<td style={styles.tdRight}>
														<button onClick={() => openProduct(c)} style={styles.viewBtn}>
															View product
														</button>
														<button onClick={() => handleDelete(c.id)} style={styles.deleteBtn}>
															Delete
														</button>
													</td>
												</tr>
											);
										})}

										{sorted.length === 0 && (
											<tr>
												<td colSpan={10} style={{ textAlign: "center", padding: 20 }}>
													No campaigns match your filters.
												</td>
											</tr>
										)}
									</tbody>
								</table>
							</div>
						</div>
					</div>

					<aside style={styles.rightCol}>
						<form onSubmit={handleCreate} style={styles.createCard}>
							<h3 style={{ marginTop: 0 }}>Create Campaign</h3>

							<select value={productId} onChange={(e) => setProductId(e.target.value)} style={styles.select}>
								<option value="">Choose product…</option>
								{products.map((p) => (
									<option key={p.id} value={p.id}>
										{p.name} — {p.category}
									</option>
								))}
							</select>

							<select value={method} onChange={(e) => setMethod(e.target.value)} style={styles.select}>
								<option value="Percent">Percent (e.g. 20 = 20%)</option>
								<option value="Amount">Amount (currency off)</option>
								<option value="FixedPrice">Fixed price</option>
							</select>

							<input
								placeholder="Value"
								type="number"
								step="0.01"
								value={value}
								onChange={(e) => {
									setFormError(null);
									setValue(e.target.value);
								}}
								style={styles.numberInput}
							/>

							<div style={{ display: "flex", gap: 8 }}>
								<input
									type="date"
									value={validFrom}
									onChange={(e) => {
										setFormError(null);
										setValidFrom(e.target.value);
									}}
									style={styles.input}
								/>
								<input
									type="date"
									value={validUntil}
									onChange={(e) => {
										setFormError(null);
										setValidUntil(e.target.value);
									}}
									style={styles.input}
								/>
							</div>

							<div style={{ display: "flex", gap: 8, marginTop: 8 }}>
								<button type="submit" disabled={creating} style={styles.createBtn}>
									{creating ? "Creating…" : "Create"}
								</button>
								<button
									type="button"
									onClick={() => {
										setProductId("");
										setMethod("Amount");
										setValue("");
									}}
									style={styles.resetBtn}>
									Reset
								</button>
							</div>

							{formError && (
								<div style={styles.alert} role="alert">
									<span style={{ flex: 1 }}>{formError}</span>
									<button type="button" onClick={() => setFormError(null)} style={styles.alertClose} aria-label="Dismiss" title="Dismiss">
										×
									</button>
								</div>
							)}
						</form>
					</aside>
				</div>
			)}
		</section>
	);
};

const styles = {
	container: { maxWidth: 1200, margin: "0 auto", padding: 20, fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif" },
	headerRow: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
	actionsRow: { display: "flex", gap: 8 },
	refreshBtn: { padding: "8px 12px", border: "1px solid #e5e7eb", borderRadius: 8, background: "#fff", cursor: "pointer" },
	layout: {
		display: "grid",
		gridTemplateColumns: "1fr 360px",
		gap: 16,
		alignItems: "start",
	},
	leftCol: { display: "flex", flexDirection: "column", gap: 16 },
	refreshInlineBtn: {
		padding: "8px 12px",
		border: "1px solid #e5e7eb",
		borderRadius: 8,
		background: "#fff",
		cursor: "pointer",
		marginLeft: "auto",
		height: 38,
	},
	controlsRow: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" },
	search: { padding: "8px 10px", borderRadius: 8, border: "1px solid #e5e7eb", minWidth: 260, flex: "1 1 320px", boxSizing: "border-box" },
	select: { padding: "8px 10px", borderRadius: 8, border: "1px solid #e5e7eb", boxSizing: "border-box" },
	chartsRow: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 },
	card: { background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, padding: 16 },
	cardTitle: { margin: 0, marginBottom: 8 },
	rightCol: { position: "sticky", top: 24, alignSelf: "start" },
	createCard: { width: "100%", background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, padding: 12, display: "flex", flexDirection: "column", gap: 8, boxSizing: "border-box" },
	input: { padding: "8px 10px", borderRadius: 8, border: "1px solid #e5e7eb", width: "100%", boxSizing: "border-box", minWidth: 0 },
	numberInput: { padding: "8px 10px", borderRadius: 8, border: "1px solid #e5e7eb", width: "100%", boxSizing: "border-box", minWidth: 0, maxWidth: "100%" },
	createBtn: { padding: "8px 12px", borderRadius: 8, border: "none", background: "#2563eb", color: "#fff", cursor: "pointer" },
	resetBtn: { padding: "8px 12px", borderRadius: 8, border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer" },
	tableWrapper: { overflowX: "auto", border: "1px solid #e5e7eb", borderRadius: 12 },
	table: { width: "100%", borderCollapse: "separate", borderSpacing: 0, fontSize: 14, minWidth: 900 },
	thead: { position: "sticky", top: 0, background: "#f8fafc", zIndex: 1 },
	th: { textAlign: "left", padding: "10px 12px", fontWeight: 600, borderBottom: "1px solid #e5e7eb", whiteSpace: "nowrap" },
	thRight: { textAlign: "right", padding: "10px 12px", fontWeight: 600, borderBottom: "1px solid #e5e7eb", whiteSpace: "nowrap" },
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
	expiredBadge: { display: "inline-block", padding: "4px 8px", background: "#ffebe9", color: "#b91c1c", borderRadius: 9999 },
	activeBadge: { display: "inline-block", padding: "4px 8px", background: "#ecfdf5", color: "#065f46", borderRadius: 9999 },
	linkBtn: { border: "none", background: "transparent", padding: 0, color: "#2563eb", cursor: "pointer", textDecoration: "underline", font: "inherit" },
	viewBtn: {
		marginRight: 8,
		padding: "6px 10px",
		borderRadius: 8,
		border: "1px solid #dbeafe",
		background: "#eff6ff",
		color: "#2563eb",
		cursor: "pointer",
		fontWeight: 500,
	},
	deleteBtn: { marginLeft: 8, padding: "6px 10px", borderRadius: 8, border: "1px solid #fee2e2", background: "#fff7f7", color: "#b91c1c", cursor: "pointer" },
	thBtn: { background: "transparent", border: "none", padding: 0, cursor: "pointer", font: "inherit" },
	tableHeader: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
	alert: {
		display: "flex",
		alignItems: "center",
		gap: 8,
		marginTop: 8,
		padding: "10px 12px",
		border: "1px solid #fecaca",
		background: "#fef2f2",
		color: "#b91c1c",
		borderRadius: 8,
	},
	alertClose: {
		border: "none",
		background: "transparent",
		cursor: "pointer",
		fontSize: 18,
		lineHeight: 1,
		padding: 0,
		color: "#b91c1c",
	},
};

export default AdminCampaigns;
