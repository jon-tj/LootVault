import { useContext, useEffect, useRef, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { AuthContext } from "../js/AuthContext";
import AdminBox from "../components/AdminBox";
import { PriceTag } from "../components/PriceTag";
import { categoryOptions } from "../services/categories";
import ProductCard from "../components/ProductCard";
import { productNameToUrl } from "../services/products";
import ProductReviewContainer from "../components/ProductReviewContainer";
import { imageSrc } from "../services/images";
import { attachHub, CONSOLE_LEVEL, typesOfLevels } from "../services/realtime";
import { normalize } from "../services/normalize";

const Product = () => {
	const { user, token } = useContext(AuthContext);
	const { productName } = useParams();
	const [product, setProduct] = useState(null);
	const [recommendedProducts, setRecommendedProducts] = useState([]);
	const [loading, setLoading] = useState(true);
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

	if (loading) return <p>Loading product...</p>;
	if (!product) return <p>Product not found.</p>;

	const isDiscounted = product.discountedPrice != null && product.discountedPrice !== undefined;
	const displayPrice = isDiscounted ? product.discountedPrice : product.price;
	const priceBefore = isDiscounted ? product.price : -1;

	return (
		<>
			<div className="product-detail">
				<div className="product-image-container">
					<img src={imageSrc(product.imageUrl)} alt={product.name} className="detail-image" />
				</div>

				<div className="product-info">
					<h2>{product.name}</h2>
					<p>{product.description}</p>
					<p>
						Category:{" "}
						<a href={"/?filter=" + product.category}>
							<b>{product.category}</b>
						</a>
					</p>

					{PriceTag({
						price: displayPrice,
						priceBeforeCampaign: priceBefore,
					})}

					{isUserLoggedIn ? (
						<button className="b-primary" onClick={addToCart}>
							Add to Cart
						</button>
					) : (
						<a href="/login">
							<button className="b-primary">Log in to Add to Cart</button>
						</a>
					)}

					{isUserLoggedIn && isAdmin && (
						<AdminBox>
							<Link to={window.location.pathname + "/edit"}>
								<button className="b-secondary">Edit product page</button>
							</Link>
						</AdminBox>
					)}
				</div>
			</div>

			{!isAdmin && (
				<>
					{recommendedProducts.length > 0 && (
						<div className="product-recommendations" style={{ marginBottom: "1.5em" }}>
							<h2>Recommended Products</h2>
							<section>
								<ul className="product list">
									{recommendedProducts.map((p) => {
										const recDiscounted = p.discountedPrice != null && p.discountedPrice !== undefined;
										const recDisplay = recDiscounted ? p.discountedPrice : p.price;
										const recBefore = recDiscounted ? p.price : -1;

										return <ProductCard key={p.id} title={p.name} price={recDisplay} priceBeforeCampaign={recBefore} href={`/product/${productNameToUrl(p.name)}`} description={p.description} img={imageSrc(p.imageUrl)} />;
									})}
								</ul>
							</section>
						</div>
					)}

					<div className="customer-reviews">
						<h2>Customer Reviews</h2>
						<ProductReviewContainer productId={product.id} isUserLoggedIn={isUserLoggedIn} />
					</div>
				</>
			)}
		</>
	);
};

export default Product;
