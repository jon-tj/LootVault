import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { AuthContext } from "../js/AuthContext";
import { useParams, useNavigate } from "react-router-dom";

const OrderPage = () => {
	const { id } = useParams();
	const navigate = useNavigate();
	const { token } = useContext(AuthContext);

	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);
	const [order, setOrder] = useState(null);

	const printRef = useRef(null);

	useEffect(() => {
		let ignore = false;
		const load = async () => {
			setLoading(true);
			setError(null);
			try {
				const oRes = await fetch(`/api/user/order/${encodeURIComponent(id)}`, {
					headers: authHeaders(token),
					credentials: "include",
				});
				if (!oRes.ok) {
					let msg = `Failed to fetch order: ${oRes.status}`;
					try {
						const data = await oRes.json();
						if (data?.error) msg = data.error;
					} catch {}
					throw new Error(msg);
				}
				const oJson = await oRes.json();
				if (!ignore) setOrder(oJson);
			} catch (e) {
				if (!ignore) setError(e?.message || String(e));
			} finally {
				if (!ignore) setLoading(false);
			}
		};
		load();
		return () => {
			ignore = true;
		};
	}, [id, token]);

	const currency = useMemo(() => new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }), []);
	const formatMoney = (n) => currency.format(Number(n || 0));

	const lines = useMemo(() => (order?.lines ?? order?.Lines) || [], [order]);

	const status = (order?.status ?? order?.Status) || "Unknown";
	const orderId = order?.id ?? order?.Id ?? id;
	const orderTime = order?.orderReceivedTime ?? order?.OrderReceivedTime;
	const orderText = order?.orderText ?? order?.text ?? order?.notes ?? order?.description ?? null;

	const PrintStyles = () => (
		<style>{`
      @media print {
        body * { visibility: hidden; }
        .print-area, .print-area * { visibility: visible; }
        .print-area { position: absolute; left: 0; top: 0; width: 100%; }
        .no-print { display: none !important; }
      }
    `}</style>
	);

	return (
		<section style={styles.container}>
			<PrintStyles />

			{loading && <p>Loading order…</p>}
			{error && (
				<div style={styles.alert} role="alert">
					<span style={{ flex: 1 }}>{error}</span>
					<button type="button" onClick={() => setError(null)} style={styles.alertClose} aria-label="Dismiss" title="Dismiss">
						×
					</button>
				</div>
			)}

			{!loading && !error && order && (
				<div style={styles.layoutSingle} className="print-area" ref={printRef}>
					<header style={styles.headerRow}>
						<div>
							<h1 style={{ margin: 0 }}>Invoice</h1>
							<div
								style={{
									display: "flex",
									alignItems: "center",
									gap: 8,
									marginTop: 6,
								}}>
								<code style={styles.codePill}>ID: {orderId}</code>
							</div>
							<p style={{ margin: "6px 0 0", color: "#475569" }}>{orderTime ? new Date(orderTime).toLocaleString() : ""}</p>
						</div>
						<div style={styles.actionsRow}>{renderStatusBadge(status)}</div>
					</header>

					<div style={styles.card}>
						<div
							style={{
								display: "grid",
								gridTemplateColumns: "repeat(auto-fit, minmax(220px,1fr))",
								gap: 12,
							}}>
							<Stat
								label="Order ID"
								value={
									<span
										style={{
											fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
										}}>
										{orderId}
									</span>
								}
							/>
							<Stat label="Date" value={orderTime ? new Date(orderTime).toLocaleString() : "—"} />
							<Stat label="Order Status" value={status} />
						</div>
						{orderText ? (
							<div
								style={{
									marginTop: 10,
									padding: 12,
									border: "1px solid #e5e7eb",
									borderRadius: 10,
									background: "#f8fafc",
								}}>
								<div style={{ color: "#6b7280", fontSize: 12, marginBottom: 4 }}>Order text</div>
								<div style={{ whiteSpace: "pre-wrap" }}>{String(orderText)}</div>
							</div>
						) : null}
					</div>

					<div style={styles.card}>
						<div style={styles.tableHeader}>
							<h3 style={styles.cardTitle}>Items ({lines.length})</h3>
						</div>
						<div style={styles.tableWrapper}>
							<table style={styles.table}>
								<thead style={styles.thead}>
									<tr>
										<th style={styles.th}>Product</th>
										<th style={styles.thRight}>Quantity</th>
									</tr>
								</thead>
								<tbody>
									{lines.map((l, idx) => (
										<tr key={idx} style={idx % 2 ? styles.trOdd : undefined}>
											<td style={styles.td}>{l.productName ?? l.ProductName}</td>
											<td style={styles.tdRight}>{l.quantity ?? l.Quantity}</td>
										</tr>
									))}
									{lines.length === 0 && (
										<tr>
											<td colSpan={2} style={{ textAlign: "center", padding: 20 }}>
												No items.
											</td>
										</tr>
									)}
								</tbody>
							</table>
						</div>
					</div>

					<div style={styles.card}>
						<div
							style={{
								display: "flex",
								alignItems: "center",
								justifyContent: "space-between",
								gap: 12,
								flexWrap: "wrap",
							}}>
							<div>
								<strong>Total:</strong> {formatMoney(order?.totalAmount ?? order?.TotalAmount ?? 0)}
							</div>
							<div style={{ display: "flex", gap: 8 }} className="no-print">
								<button style={styles.resetBtn} onClick={() => navigate(-1)}>
									Back
								</button>
								<button style={styles.refreshBtn} onClick={() => navigate(0)}>
									Refresh
								</button>
								<button style={styles.createBtn} onClick={() => window.print()}>
									Print invoice
								</button>
							</div>
						</div>
					</div>
				</div>
			)}
		</section>
	);
};

function renderStatusBadge(status) {
	const s = String(status || "");
	const isPending = /pending/i.test(s);
	const isCart = /cart/i.test(s);
	const isCompleted = /complete|paid|fulfilled/i.test(s);
	const isCancelled = /cancel/i.test(s);

	if (isPending) return <span style={styles.pendingBadge}>Payment Pending</span>;
	if (isCart) return <span style={styles.cartBadge}>Cart</span>;
	if (isCompleted) return <span style={styles.activeBadge}>Completed</span>;
	if (isCancelled) return <span style={styles.expiredBadge}>Cancelled</span>;
	return <span style={styles.neutralBadge}>{s || "Unknown"}</span>;
}

function Stat({ label, value }) {
	return (
		<div style={{ padding: 12, border: "1px solid #e5e7eb", borderRadius: 10 }}>
			<div style={{ color: "#6b7280", fontSize: 12 }}>{label}</div>
			<div style={{ fontSize: 18, fontWeight: 600 }}>{value}</div>
		</div>
	);
}

function authHeaders(token) {
	const h = { "Content-Type": "application/json" };
	if (token) h["Authorization"] = `Bearer ${token}`;
	return h;
}

const styles = {
	container: {
		maxWidth: 900,
		margin: "0 auto",
		padding: 20,
		fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
	},
	headerRow: {
		display: "flex",
		alignItems: "flex-start",
		justifyContent: "space-between",
		marginBottom: 12,
	},
	actionsRow: { display: "flex", gap: 8, alignItems: "center" },
	refreshBtn: {
		padding: "8px 12px",
		border: "1px solid #e5e7eb",
		borderRadius: 8,
		background: "#fff",
		cursor: "pointer",
	},
	layoutSingle: { display: "flex", flexDirection: "column", gap: 16 },
	card: {
		background: "#fff",
		border: "1px solid #e5e7eb",
		borderRadius: 12,
		padding: 16,
	},
	cardTitle: { margin: 0, marginBottom: 8 },
	tableHeader: {
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
		marginBottom: 8,
	},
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
	pendingBadge: {
		display: "inline-block",
		padding: "4px 8px",
		background: "#fff7ed",
		color: "#9a3412",
		borderRadius: 9999,
	},
	cartBadge: {
		display: "inline-block",
		padding: "4px 8px",
		background: "#eff6ff",
		color: "#1d4ed8",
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
	codePillSmall: {
		display: "inline-block",
		padding: "1px 6px",
		background: "#f1f5f9",
		border: "1px solid #e2e8f0",
		borderRadius: 9999,
		fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
		fontSize: 12,
	},
	createBtn: {
		padding: "8px 12px",
		borderRadius: 8,
		border: "none",
		background: "#2563eb",
		color: "#fff",
		cursor: "pointer",
	},
	resetBtn: {
		padding: "8px 12px",
		borderRadius: 8,
		border: "1px solid #e5e7eb",
		background: "#fff",
		cursor: "pointer",
	},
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

export default OrderPage;
