import { useContext, useEffect, useRef, useState, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { AuthContext } from "../js/AuthContext";
import ProductCard from "../components/ProductCard";
import { categoryOptions } from "../services/categories";
import { productNameToUrl } from "../services/products";
import ProductReviewContainer from "../components/ProductReviewContainer";
import { imageSrc } from "../services/images";
import { attachHub, CONSOLE_LEVEL, typesOfLevels } from "../services/realtime";
import { normalize } from "../services/normalize";
import { formatMoney } from "../services/formatMoney";

const Product = () => {
	const { user, token } = useContext(AuthContext);
	const { productName } = useParams();
	const [product, setProduct] = useState(null);
	const [recommendedProducts, setRecommendedProducts] = useState([]);
	const [loading, setLoading] = useState(true);
	const [pageError, setPageError] = useState(null);

	const isAdmin = user?.roles.includes("Admin");
	const isUserLoggedIn = user !== null;
	const navigate = useNavigate();

	const productRef = useRef(product);
	useEffect(() => {
		productRef.current = product;
	}, [product]);

	async function addToCart() {
		try {
			const response = await fetch(`/api/user/cart/add/${productName}`, {
				method: "POST",
				headers: token ? { Authorization: `Bearer ${token}` } : {},
			});
			if (!response.ok) throw new Error("Failed to add to cart");
			navigate("/cart");
		} catch (error) {
			console.error(error);
			alert("Could not add product to cart.");
		}
	}

	useEffect(() => {
		let cancelled = false;

		(async () => {
			setLoading(true);
			setPageError(null);
			try {
				const res = await fetch(`/api/products?name=${productName}`);
				const data = await res.json();

				if (!data?.[0]) {
					if (!cancelled) {
						setProduct(null);
						setRecommendedProducts([]);
					}
					return;
				}

				const prod = data[0];
				const catOpt = categoryOptions.find((c) => c.id === prod.category);
				if (!cancelled) {
					setProduct({
						...prod,
						categoryId: prod.category,
						category: catOpt?.label ?? String(prod.category),
					});
				}

				const recRes = await fetch(`/api/products/${prod.id}/recommendations`);
				let recs = (await recRes.json()) ?? [];
				recs = recs.filter((p) => p.id !== prod.id);
				if (!cancelled) setRecommendedProducts(recs);
			} catch (err) {
				console.error("Failed to fetch product:", err);
				if (!cancelled) {
					setPageError("We couldn't load this product. Please try again.");
					setProduct(null);
					setRecommendedProducts([]);
				}
			} finally {
				if (!cancelled) setLoading(false);
			}
		})();

		return () => {
			cancelled = true;
		};
	}, [productName]);

	useEffect(() => {
		const { connection: conn, detach } = attachHub("/hubs/products", () => token || null);

		const onChange = (msg) => {
			const kind = msg.kind;
			const payload = msg.product ? normalize(msg.product) : null;
			const deletedId = msg.Id ?? msg.id ?? null;

			if (kind === "deleted") {
				const current = productRef.current;
				if (current && deletedId === current.id) navigate("/", { replace: true });
				setRecommendedProducts((prev) => prev.filter((p) => p.id !== deletedId));
				return;
			}
			if (!payload) return;

			if (productRef.current && payload.id === productRef.current.id) {
				setProduct((prev) => (prev ? { ...prev, ...payload, categoryId: payload.categoryId ?? prev.categoryId, category: payload.categoryName ?? (payload.categoryId != null ? categoryOptions.find((c) => c.id === payload.categoryId)?.label ?? String(payload.categoryId) : prev.category) } : prev));
			}

			setRecommendedProducts((prev) => {
				const i = prev.findIndex((p) => p.id === payload.id);
				if (i === -1) return prev;
				const copy = prev.slice();
				copy[i] = { ...copy[i], ...payload };
				return copy;
			});
		};

		conn.on("productChanged", onChange);

		let cancelled = false;
		(async () => {
			try {
				await conn.ensureStarted();
				if (!cancelled && CONSOLE_LEVEL === typesOfLevels.INFORMATION) console.log("Product hub connected");
			} catch (e) {
				if (!cancelled) console.error("Product hub start failed", e);
			}
		})();

		return () => {
			cancelled = true;
			conn.off("productChanged", onChange);
			detach();
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [token]);

	const isDiscounted = product?.discountedPrice != null && product?.discountedPrice !== undefined;
	const displayPrice = isDiscounted ? product?.discountedPrice : product?.price;
	const priceBefore = isDiscounted ? product?.price : -1;

	const savings = useMemo(() => {
		if (!isDiscounted) return 0;
		const a = Number(product?.price || 0) - Number(product?.discountedPrice || 0);
		return a > 0 ? a : 0;
	}, [isDiscounted, product]);

	if (loading) return <Skeleton />;
	if (pageError) return <ErrorState message={pageError} />;
	if (!product) return <EmptyState />;

	return (
		<section style={styles.container}>
			<Breadcrumbs category={product.category} name={product.name} />

			<div style={styles.hero}>
				<div style={styles.mediaWrap}>
					<img src={imageSrc(product.imageUrl)} alt={product.name} style={styles.image} loading="eager" />
					{isDiscounted && (
						<div style={styles.discountBadge} aria-label="Discount badge">
							Save {formatMoney(savings)}
						</div>
					)}
				</div>

				<div style={styles.infoCol}>
					<header style={styles.titleRow}>
						<h1 style={styles.title}>{product.name}</h1>
						<span style={styles.categoryPill}>{product.category}</span>
					</header>

					<p style={styles.description}>{product.description}</p>

					<Divider />

					<PriceBlock displayPrice={displayPrice} priceBefore={priceBefore} />

					<div style={styles.ctaRow}>
						{isUserLoggedIn ? (
							<button style={styles.primaryBtn} onClick={addToCart} aria-label="Add to cart">
								Add to Cart
							</button>
						) : (
							<Link to="/login" style={{ textDecoration: "none" }}>
								<button style={styles.primaryBtn}>Log in to Add to Cart</button>
							</Link>
						)}

						{isUserLoggedIn && isAdmin && (
							<button style={styles.iconBtn} onClick={() => navigate(window.location.pathname + "/edit")}>
								<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ marginRight: 6 }}>
									<path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25z" fill="currentColor" />
									<path d="M20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" fill="currentColor" />
								</svg>
								Edit product
							</button>
						)}
					</div>
				</div>
			</div>

			{recommendedProducts.length > 0 && (
				<section style={styles.section}>
					<div style={styles.sectionHeader}>
						<h2 style={styles.sectionTitle}>Recommended for you</h2>
					</div>
					<ul style={styles.recsGrid} className="product list">
						{recommendedProducts.map((p) => {
							const recDiscounted = p.discountedPrice != null && p.discountedPrice !== undefined;
							const recDisplay = recDiscounted ? p.discountedPrice : p.price;
							const recBefore = recDiscounted ? p.price : -1;
							return (
								<li key={p.id} style={{ listStyle: "none", height: "100%" }}>
									<div style={{ height: "100%", display: "flex" }}>
										<ProductCard title={p.name} price={recDisplay} priceBeforeCampaign={recBefore} href={`/product/${productNameToUrl(p.name)}`} description={p.description} img={imageSrc(p.imageUrl)} />
									</div>
								</li>
							);
						})}
					</ul>
				</section>
			)}

			<section style={styles.section}>
				<h2 style={styles.sectionTitle}>Customer Reviews</h2>
				<div style={styles.card}>
					<ProductReviewContainer productId={product.id} isUserLoggedIn={isUserLoggedIn} />
				</div>
			</section>
		</section>
	);
};

function Skeleton() {
	return (
		<section style={styles.container}>
			<div style={styles.hero}>
				<div style={styles.mediaWrap}>
					<div style={styles.skeletonImg} />
				</div>
				<div style={styles.infoCol}>
					<div style={styles.card}>
						<div style={styles.skeletonLine} />
						<div style={{ ...styles.skeletonLine, width: "60%" }} />
						<div style={{ ...styles.skeletonLine, width: "40%" }} />
					</div>
				</div>
			</div>
		</section>
	);
}

function EmptyState() {
	return (
		<section style={styles.container}>
			<div style={styles.emptyCard}>
				<h2 style={{ margin: 0 }}>Product not found</h2>
				<p style={{ margin: "6px 0 0" }}>Try browsing categories or searching again.</p>
				<Link to="/" style={{ textDecoration: "none", marginTop: 8 }}>
					<button style={styles.secondaryBtn}>Go to homepage</button>
				</Link>
			</div>
		</section>
	);
}

function ErrorState({ message }) {
	return (
		<section style={styles.container}>
			<div
				style={{
					...styles.card,
					borderColor: "#fecaca",
					background: "#fff7f7",
				}}>
				<h3 style={{ marginTop: 0, color: "#b91c1c" }}>Something went wrong</h3>
				<p style={{ marginBottom: 8 }}>{message}</p>
				<button onClick={() => window.location.reload()} style={styles.resetBtn}>
					Retry
				</button>
			</div>
		</section>
	);
}

function Breadcrumbs({ category, name }) {
	return (
		<nav aria-label="Breadcrumb" style={styles.breadcrumbs}>
			<Link to="/" style={styles.crumb}>
				Home
			</Link>
			<span style={styles.crumbSep}>/</span>
			<Link to={`/?filter=${encodeURIComponent(category || "")}`} style={styles.crumb}>
				{category || "Merch"}
			</Link>
			<span style={styles.crumbSep}>/</span>
			<span style={{ ...styles.crumb, color: "#0f172a", fontWeight: 600 }}>{name}</span>
		</nav>
	);
}

function PriceBlock({ displayPrice, priceBefore }) {
	return (
		<div style={styles.priceWrap}>
			<div style={styles.priceLeft}>
				<div style={styles.bigPrice}>{formatMoney(displayPrice)}</div>
				{priceBefore > 0 && <s style={styles.compareAt}>{formatMoney(priceBefore)}</s>}
			</div>
			{priceBefore > 0 && <span style={styles.savingsPill}>Save {formatMoney(priceBefore - displayPrice)}</span>}
		</div>
	);
}

function Divider() {
	return <div style={styles.divider} role="separator" />;
}

const styles = {
	container: {
		maxWidth: 1160,
		margin: "0 auto",
		padding: 24,
		fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
		color: "#0f172a",
	},

	breadcrumbs: {
		display: "flex",
		alignItems: "center",
		gap: 10,
		color: "#64748b",
		marginBottom: 16,
		fontSize: 14,
	},
	crumb: { color: "#64748b", textDecoration: "none" },
	crumbSep: { color: "#cbd5e1" },
	crumbBadge: {
		padding: "2px 10px",
		borderRadius: 9999,
		background: "#f1f5f9",
		border: "1px solid #e2e8f0",
		color: "#0f172a",
		fontWeight: 600,
	},

	hero: {
		display: "grid",
		gridTemplateColumns: "minmax(320px, 520px) 1fr",
		gap: 24,
		alignItems: "start",
	},
	mediaWrap: {
		position: "sticky",
		top: 24,
		background: "#fff",
		border: "1px solid #e5e7eb",
		borderRadius: 16,
		padding: 12,
		boxShadow: "0 6px 20px rgba(2,6,23,.06)",
	},
	image: {
		width: "100%",
		height: "auto",
		borderRadius: 12,
		objectFit: "contain",
		background: "#f8fafc",
	},
	discountBadge: {
		position: "absolute",
		top: 18,
		left: 18,
		background: "#16a34a",
		color: "#fff",
		padding: "6px 10px",
		borderRadius: 9999,
		fontWeight: 700,
		boxShadow: "0 1px 2px rgba(0,0,0,0.12)",
	},

	infoCol: {
		display: "flex",
		flexDirection: "column",
		gap: 16,
		paddingTop: 12,
	},
	titleRow: {
		display: "flex",
		alignItems: "center",
		gap: 12,
		flexWrap: "wrap",
	},
	title: { margin: 0, fontSize: 32, lineHeight: 1.05, letterSpacing: -0.3 },
	categoryPill: {
		padding: "4px 10px",
		background: "#eff6ff",
		color: "#1d4ed8",
		border: "1px solid #dbeafe",
		borderRadius: 9999,
		fontSize: 13,
		fontWeight: 600,
	},
	description: { margin: 0, color: "#334155", lineHeight: 1.6, marginTop: 15},
	divider: { height: 1, background: "#e5e7eb", margin: "12px 0" },

	card: {
		background: "#fff",
		border: "1px solid #e5e7eb",
		borderRadius: 16,
		padding: 16,
		boxShadow: "0 6px 20px rgba(2,6,23,.04)",
	},
	cardRow: {
		display: "flex",
		alignItems: "center",
		gap: 12,
		justifyContent: "space-between",
	},

	priceWrap: {
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
	},
	priceLeft: { display: "flex", alignItems: "baseline", gap: 12 },
	bigPrice: { fontSize: 34, fontWeight: 800, letterSpacing: -0.2 },
	compareAt: { color: "#94a3b8", fontSize: 16 },
	savingsPill: {
		padding: "6px 12px",
		background: "#ecfdf5",
		color: "#065f46",
		border: "1px solid #bbf7d0",
		borderRadius: 9999,
		fontSize: 13,
		fontWeight: 700,
	},

	ctaRow: {
		display: "flex",
		alignItems: "center",
		gap: 12,
		flexWrap: "wrap",
		marginTop: 14,
	},
	primaryBtn: {
		padding: "12px 16px",
		borderRadius: 12,
		border: "1px solid #1d4ed8",
		background: "#2563eb",
		color: "#fff",
		cursor: "pointer",
		fontWeight: 800,
		letterSpacing: ".2px",
		boxShadow: "0 8px 22px rgba(29,78,216,.15)",
	},
	secondaryBtn: {
		padding: "10px 14px",
		borderRadius: 12,
		border: "1px solid #dbeafe",
		background: "#eff6ff",
		color: "#1d4ed8",
		cursor: "pointer",
		fontWeight: 700,
	},
	iconBtn: {
		padding: "12px 16px",
		borderRadius: 12,
		border: "1px solid #e2e8f0",
		background: "#f8fafc",
		color: "#111827",
		cursor: "pointer",
		fontWeight: 700,
		display: "inline-flex",
		alignItems: "center",
	},
	linkBtn: { color: "#2563eb", textDecoration: "none", fontWeight: 600 },

	section: { marginTop: 28 },
	sectionHeader: {
		display: "flex",
		alignItems: "center",
		gap: 8,
		marginBottom: 8,
	},
	sectionTitle: { margin: 0, fontSize: 18, marginBottom: 15 },
	recsGrid: {
		display: "grid",
		gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
		gap: 16,
		padding: 0,
		margin: 0,
		alignItems: "stretch",
		gridAutoRows: "1fr",
	},
	badge: {
		marginLeft: "auto",
		display: "inline-block",
		padding: "2px 8px",
		background: "#f1f5f9",
		border: "1px solid #e5e7eb",
		borderRadius: 9999,
		fontSize: 12,
	},

	emptyCard: {
		background: "#fff",
		border: "1px solid #e5e7eb",
		borderRadius: 16,
		padding: 24,
		textAlign: "center",
	},
	resetBtn: {
		padding: "10px 14px",
		borderRadius: 10,
		border: "1px solid #e5e7eb",
		background: "#fff",
		cursor: "pointer",
	},

	skeletonImg: {
		height: 440,
		background: "linear-gradient(90deg,#f3f4f6 25%,#e5e7eb 50%,#f3f4f6 75%)",
		backgroundSize: "400% 100%",
		animation: "shimmer 1.2s ease-in-out infinite",
		borderRadius: 14,
	},
	skeletonLine: {
		height: 16,
		background: "linear-gradient(90deg,#f3f4f6 25%,#e5e7eb 50%,#f3f4f6 75%)",
		backgroundSize: "400% 100%",
		animation: "shimmer 1.2s ease-in-out infinite",
		borderRadius: 8,
	},
};

export default Product;
