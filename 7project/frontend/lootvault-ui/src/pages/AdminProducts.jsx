import React, { useEffect, useMemo, useState, useContext, useRef } from "react";
import { AuthContext } from "../js/AuthContext";
import { imageSrc } from "../services/images";
import AdminCardComponent from "../components/AdminCardComponent";
import { createHubConnection } from "../services/realtime";

const CATEGORY_NAMES = ["Unknown", "Games", "Accessories", "Consoles", "Merch", "Buffs"];
const toCategoryId = (catg) => {
	if (catg == null) return "";
	if (typeof catg === "number") return String(catg);

	const s = String(catg).trim();
	if (!isNaN(Number(s))) return s;
	const idx = CATEGORY_NAMES.findIndex((n) => n.toLowerCase() === s.toLowerCase());
	return idx >= 0 ? String(idx) : "";
};

const AdminProducts = () => {
	const { token } = useContext(AuthContext);

	const [products, setProducts] = useState([]);
	const [loading, setLoading] = useState(true);
	const [pageError, setPageError] = useState(null);

	const [search, setSearch] = useState("");
	const [categoryFilter, setCategoryFilter] = useState("");

	// Pagination / Lazy-load
	const [pageSize, setPageSize] = useState(9);
	const [page, setPage] = useState(1);
	const [useLazy, setUseLazy] = useState(true);
	const sentinelRef = useRef(null);
	const observerRef = useRef(null);

	const [newProduct, setNewProduct] = useState({
		name: "",
		price: "",
		description: "",
		category: "",
		imageFile: null,
		imagePreview: null,
	});

	useEffect(() => {
		loadProducts();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [token]);

	useEffect(() => {
		setPage(1);
	}, [search, categoryFilter, pageSize, useLazy]);

	useEffect(() => {
		if (!useLazy) return;
		const el = sentinelRef.current;
		if (!el) return;
		observerRef.current?.disconnect?.();
		observerRef.current = new IntersectionObserver((entries) => {
			if (entries[0]?.isIntersecting) {
				setPage((p) => p + 1);
			}
		});
		observerRef.current.observe(el);
		return () => observerRef.current?.disconnect?.();
	}, [useLazy]);

	function authHeaders() {
		const h = {};
		if (token) h["Authorization"] = `Bearer ${token}`;
		return h;
	}

	async function loadProducts() {
		setLoading(true);
		setPageError(null);
		try {
			const res = await fetch("/api/products", { headers: authHeaders(), credentials: "include" });
			if (!res.ok) throw new Error(`Failed to fetch products: ${res.status}`);
			const data = await res.json();

			const normalized = (data || []).map((p) => {
				const idString = toCategoryId(p.category);
				const name = typeof p.category === "number" ? CATEGORY_NAMES[p.category] || String(p.category) : String(p.category ?? "");
				return {
					...p,
					category: idString,
					_categoryId: idString,
					_categoryName: name,
					imagePreview: imageSrc(p.imageUrl),
				};
			});

			setProducts(normalized);
		} catch (e) {
			console.error(e);
			setPageError(e?.message || String(e));
		} finally {
			setLoading(false);
		}
	}

	const categoryOptions = useMemo(() => {
		const set = new Set(products.map((p) => p._categoryName).filter(Boolean));
		return Array.from(set).sort((a, b) => a.localeCompare(b));
	}, [products]);

	const visibleProducts = useMemo(() => {
		const q = search.trim().toLowerCase();
		return products.filter((p) => {
			if (categoryFilter && p._categoryName !== categoryFilter) return false;
			if (!q) return true;
			const hay = `${p.name} ${p.description ?? ""} ${p._categoryName}`.toLowerCase();
			return hay.includes(q);
		});
	}, [products, search, categoryFilter]);

	useEffect(() => {
		const conn = createHubConnection("/hubs/products", () => token || null);

		const normalize = (p) => ({
			id: p.Id ?? p.id,
			name: p.Name ?? p.name,
			description: p.Description ?? p.description,
			price: p.Price ?? p.price,
			category: String(p.Category ?? p.category ?? ""),
			_categoryId: String(p.Category ?? p.category ?? ""),
			_categoryName: CATEGORY_NAMES[p.Category ?? p.category] || "Unknown",
			imageUrl: p.ImageUrl ?? p.imageUrl,
			discountedPrice: p.DiscountedPrice ?? p.campaignPrice ?? p.discountedPrice ?? null,
			imagePreview: imageSrc(p.ImageUrl ?? p.imageUrl),
		});

		const onChange = (msg) => {
			console.log("[admin] productChanged:", msg);
			setProducts((prev) => {
				if (msg.kind === "deleted") return prev.filter((x) => x.id !== msg.id);
				if (!msg.product) return prev;

				const np = normalize(msg.product);
				const i = prev.findIndex((x) => x.id === np.id);
				if (i === -1) return [np, ...prev];
				const copy = prev.slice();
				copy[i] = { ...copy[i], ...np };
				return copy;
			});
		};

		conn.on("productChanged", onChange);
		conn
			.start()
			.then(() => console.log("Admin hub connected"))
			.catch(console.error);

		return () => {
			conn.off("productChanged", onChange);
			conn.stop();
		};
	}, [token, setProducts]);

	// Pagination logic
	const totalPages = Math.max(1, Math.ceil(visibleProducts.length / pageSize));
	const clampedPage = Math.min(page, totalPages);
	const sliceEnd = useLazy ? clampedPage * pageSize : clampedPage * pageSize;
	const sliceStart = useLazy ? 0 : (clampedPage - 1) * pageSize;
	const paged = visibleProducts.slice(sliceStart, sliceEnd);
	const hasMore = useLazy && paged.length < visibleProducts.length;

	async function handleUpdate(p) {
		const formData = new FormData();
		formData.append("name", p.name);
		formData.append("price", p.price);
		formData.append("description", p.description || "");
		formData.append("category", p._categoryId ?? toCategoryId(p.category));
		if (p.imageFile) formData.append("image", p.imageFile);

		try {
			const res = await fetch(`/api/products/${p.id}`, {
				method: "PUT",
				body: formData,
				headers: { ...authHeaders() },
				credentials: "include",
			});
			if (!res.ok) throw new Error("Update failed");
			await loadProducts();
		} catch (e) {
			console.error(e);
			alert(e?.message || String(e));
		}
	}

	async function handleDelete(id) {
		if (!window.confirm("Delete product?")) return;
		try {
			const res = await fetch(`/api/products/${id}`, {
				method: "DELETE",
				headers: { ...authHeaders() },
				credentials: "include",
			});
			if (!res.ok) throw new Error("Delete failed");
			setProducts((prev) => prev.filter((p) => p.id !== id));
		} catch (e) {
			console.error(e);
			alert(e?.message || String(e));
		}
	}

	async function handleAdd() {
		const formData = new FormData();
		formData.append("name", newProduct.name);
		formData.append("description", newProduct.description);
		formData.append("price", newProduct.price);
		formData.append("category", toCategoryId(newProduct.category));
		if (newProduct.imageFile) formData.append("image", newProduct.imageFile);

		try {
			const res = await fetch("/api/products", {
				method: "POST",
				body: formData,
				headers: { ...authHeaders() },
				credentials: "include",
			});
			if (!res.ok) {
				const text = await res.text();
				console.error("Add failed:", res.status, text);
				throw new Error("Add failed");
			}
			setNewProduct({ name: "", price: "", description: "", category: "", imageFile: null, imagePreview: null });
			await loadProducts();
		} catch (e) {
			console.error(e);
			alert(e?.message || String(e));
		}
	}

	return (
		<section style={ui.container}>
			<header style={ui.headerRow}>
				<h1 style={{ margin: 0 }}>Products — Admin</h1>
			</header>

			{loading && <p>Loading products…</p>}
			{pageError && <p style={{ color: "#ef4444" }}>Error: {pageError}</p>}

			{!loading && !pageError && (
				<div style={ui.layout}>
					<div style={ui.leftCol}>
						<div style={ui.controlsRow}>
							<input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or description…" style={ui.search} />

							<select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} style={ui.select}>
								<option value="">All categories</option>
								{categoryOptions.map((name) => (
									<option key={name} value={name}>
										{name}
									</option>
								))}
							</select>

							<label style={{ display: "flex", alignItems: "center", gap: 6 }}>
								<input type="checkbox" checked={useLazy} onChange={(e) => setUseLazy(e.target.checked)} />
								Auto-load scroll
							</label>

							<select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} style={ui.select}>
								{[9, 12, 24, 48, 96].map((n) => (
									<option key={n} value={n}>
										{n} / page
									</option>
								))}
							</select>

							<button style={ui.refreshInlineBtn} onClick={loadProducts}>
								Refresh
							</button>
						</div>

						<div style={ui.grid}>
							<AdminCardComponent product={newProduct} setProducts={setNewProduct} onSave={handleAdd} isNew />

							{paged.map((p) => (
								<AdminCardComponent key={p.id} product={p} setProducts={setProducts} onSave={handleUpdate} onDelete={handleDelete} />
							))}
						</div>

						{!useLazy && (
							<div style={ui.paginationRow}>
								<button style={ui.pageBtn} disabled={clampedPage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
									Prev
								</button>
								<span style={{ padding: "0 8px" }}>
									Page {clampedPage} / {totalPages}
								</span>
								<button style={ui.pageBtn} disabled={clampedPage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
									Next
								</button>
							</div>
						)}

						{useLazy && (
							<div style={{ display: "grid", placeItems: "center", marginTop: 8 }}>
								{hasMore ? (
									<>
										<button style={ui.pageBtn} onClick={() => setPage((p) => p + 1)}>
											Load more
										</button>
										<div ref={sentinelRef} style={{ height: 1 }} />
									</>
								) : (
									<span style={{ color: "#6b7280", fontSize: 12 }}>No more products</span>
								)}
							</div>
						)}
					</div>

					<aside style={ui.rightCol}>
						<div style={ui.card}>
							<h3 style={{ margin: 0 }}>Tips</h3>
							<ul style={{ margin: 8, paddingLeft: 18, color: "#4b5563" }}>
								<li>Click an image to upload or replace.</li>
								<li>Switch between infinite scroll and pagination.</li>
							</ul>
						</div>
					</aside>
				</div>
			)}
		</section>
	);
};

const ui = {
	container: { maxWidth: 1200, margin: "0 auto", padding: 20, fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif" },
	headerRow: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
	layout: { display: "grid", gridTemplateColumns: "1fr 320px", gap: 16, alignItems: "start" },
	leftCol: { display: "flex", flexDirection: "column", gap: 16 },
	rightCol: { position: "sticky", top: 24, alignSelf: "start" },
	controlsRow: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" },
	search: { padding: "8px 10px", borderRadius: 8, border: "1px solid #e5e7eb", minWidth: 260, flex: "1 1 320px" },
	select: { padding: "8px 10px", borderRadius: 8, border: "1px solid #e5e7eb" },
	refreshInlineBtn: { padding: "8px 12px", border: "1px solid #e5e7eb", borderRadius: 8, background: "#fff", cursor: "pointer" },
	grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 16, alignItems: "stretch" },
	paginationRow: { display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 8 },
	pageBtn: { padding: "8px 12px", borderRadius: 8, border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer" },
	card: { background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, padding: 12 },
};

export default AdminProducts;
