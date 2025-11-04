import { useContext, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { AuthContext } from "../js/AuthContext";
import { categoryOptions } from "../services/categories";
import { imageSrc } from "../services/images";

const EditProduct = () => {
	const { productName } = useParams();
	const navigate = useNavigate();
	const { token, user } = useContext(AuthContext);

	const isAdmin = !!user?.roles?.includes("Admin");

	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");

	const [prod, setProd] = useState(null);

	const [name, setName] = useState("");
	const [desc, setDesc] = useState("");
	const [price, setPrice] = useState("");
	const [category, setCategory] = useState("");
	const [imageFile, setImageFile] = useState(null);
	const [imagePreview, setImagePreview] = useState(null);

	useEffect(() => {
		let revoke;
		if (imageFile) {
			const url = URL.createObjectURL(imageFile);
			setImagePreview(url);
			revoke = () => URL.revokeObjectURL(url);
		} else {
			setImagePreview(null);
		}
		return () => revoke && revoke();
	}, [imageFile]);

	useEffect(() => {
		async function load() {
			setLoading(true);
			setError("");
			try {
				const res = await fetch(`/api/products?name=${productName}`);
				const data = await res.json();
				const p = data?.[0];
				if (!p) {
					setError("Product not found.");
					setLoading(false);
					return;
				}
				const safePic = p.imageUrl ? encodeURIComponent(p.imageUrl) : null;
				const catValue = typeof p.category === "number" ? String(p.category) : String(categoryOptions.find((c) => c.label === p.category)?.id ?? "");
				setProd(p);
				setName(p.name || "");
				setDesc(p.description || "");
				setPrice(String(p.price ?? ""));
				setCategory(catValue);
				setImagePreview(imageSrc(safePic));
			} catch (e) {
				setError("Failed to load product.");
			} finally {
				setLoading(false);
			}
		}
		load();
	}, [productName]);

	const headers = useMemo(() => (token ? { Authorization: `Bearer ${token}` } : {}), [token]);

	async function handleSave(e) {
		e.preventDefault();
		if (!isAdmin || !prod) return;

		setSaving(true);
		setError("");

		const form = new FormData();
		form.append("name", name.trim());
		form.append("description", desc ?? "");
		form.append("price", price ?? "");

		form.append("category", category ?? "");
		if (imageFile) form.append("image", imageFile);

		try {
			const res = await fetch(`/api/products/${prod.id}`, {
				method: "PUT",
				headers,
				credentials: "include",
				body: form,
			});
			if (!res.ok) {
				const t = await res.text();
				throw new Error(t || `Save failed (${res.status})`);
			}

			navigate(`/product/${productName}`);
		} catch (e) {
			setError(e.message || "Could not save.");
		} finally {
			setSaving(false);
		}
	}

	if (!isAdmin) {
		return (
			<section style={sx.wrap}>
				<p>You don’t have permission to edit products.</p>
			</section>
		);
	}

	if (loading)
		return (
			<section style={sx.wrap}>
				<p>Loading…</p>
			</section>
		);
	if (error && !prod)
		return (
			<section style={sx.wrap}>
				<p style={sx.err}>{error}</p>
			</section>
		);

	return (
		<section style={sx.wrap}>
			<header style={sx.header}>
				<h1 style={{ margin: 0 }}>Edit Product</h1>
				<div style={{ display: "flex", gap: 8 }}>
					<Link to={`/product/${productName}`}>
						<button style={sx.btnGhost}>Back</button>
					</Link>
					<button form="edit-form" type="submit" style={sx.btnPrimary} disabled={saving}>
						{saving ? "Saving…" : "Save changes"}
					</button>
				</div>
			</header>

			{error && <p style={sx.err}>{error}</p>}

			<form id="edit-form" onSubmit={handleSave} style={sx.form}>
				<div style={sx.formGrid}>
					{/* Image */}
					<div style={sx.card}>
						<h3 style={sx.cardTitle}>Image</h3>
						<div style={sx.imageBox} onClick={() => document.getElementById("filepick").click()}>
							{imagePreview ? <img src={imagePreview} alt="preview" style={sx.image} /> : <div style={sx.placeholder}>+</div>}
						</div>
						<input id="filepick" type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] ?? null)} style={{ display: "none" }} />
						<button type="button" style={sx.btn} onClick={() => document.getElementById("filepick").click()}>
							Choose image
						</button>
						{imageFile && (
							<button type="button" style={sx.btnGhost} onClick={() => setImageFile(null)}>
								Remove selected
							</button>
						)}
					</div>

					{/* Fields */}
					<div style={sx.card}>
						<h3 style={sx.cardTitle}>Details</h3>
						<label style={sx.label}>Name</label>
						<input style={sx.input} value={name} onChange={(e) => setName(e.target.value)} required />

						<label style={sx.label}>Description</label>
						<textarea style={{ ...sx.input, minHeight: 100, resize: "vertical" }} value={desc} onChange={(e) => setDesc(e.target.value)} />

						<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
							<div>
								<label style={sx.label}>Price</label>
								<input style={sx.input} type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required />
							</div>
							<div>
								<label style={sx.label}>Category</label>
								<select style={sx.input} value={category} onChange={(e) => setCategory(e.target.value)}>
									{categoryOptions.map((c) => (
										<option key={c.id} value={c.id}>
											{c.label}
										</option>
									))}
								</select>
							</div>
						</div>

						<div style={{ display: "flex", gap: 8, marginTop: 12 }}>
							<button type="submit" style={sx.btnPrimary} disabled={saving}>
								{saving ? "Saving…" : "Save changes"}
							</button>
							<Link to={`/product/${productName}`}>
								<button type="button" style={sx.btnGhost}>
									Cancel
								</button>
							</Link>
						</div>
					</div>
				</div>
			</form>
		</section>
	);
};

const sx = {
	wrap: { maxWidth: 900, margin: "0 auto", padding: 20, fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif" },
	header: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
	form: { marginTop: 8 },
	formGrid: { display: "grid", gridTemplateColumns: "300px 1fr", gap: 16, alignItems: "start" },
	card: { background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, padding: 16 },
	cardTitle: { margin: 0, marginBottom: 12 },
	imageBox: { width: "100%", aspectRatio: "1 / 1", borderRadius: 12, overflow: "hidden", background: "#f8fafc", display: "grid", placeItems: "center", cursor: "pointer", border: "1px dashed #e5e7eb", marginBottom: 8 },
	image: { width: "100%", height: "100%", objectFit: "cover" },
	placeholder: { fontSize: 48, color: "#cbd5e1" },
	label: { display: "block", fontSize: 12, color: "#6b7280", marginBottom: 6, marginTop: 8 },
	input: { width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid #e5e7eb", boxSizing: "border-box" },
	btnPrimary: { padding: "10px 12px", borderRadius: 10, border: "none", background: "#2563eb", color: "#fff", cursor: "pointer" },
	btnGhost: { padding: "10px 12px", borderRadius: 10, border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer" },
	btn: { padding: "8px 12px", borderRadius: 10, border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer", width: "100%" },
	err: { color: "#b91c1c" },
};

export default EditProduct;
