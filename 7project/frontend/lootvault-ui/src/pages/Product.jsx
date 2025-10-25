import { useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { AuthContext } from "../js/AuthContext";
import AdminBox from "../components/AdminBox";
import { PriceTag } from "../components/PriceTag";
import { categoryOptions } from "../services/categories";
import ProductCard from "../components/ProductCard";
import { productNameToUrl } from "../services/products";
import ProductReviewContainer from "../components/ProductReviewContainer";

const Product = () => {
	const { user, token } = useContext(AuthContext);
	const { productName } = useParams();
	const [activeCampaign, setActiveCampaign] = useState(null);
	const [campaignByProductId, setCampaignByProductId] = useState(new Map());
	const [product, setProduct] = useState(null);
	const [loading, setLoading] = useState(true);
	const isAdmin = user?.roles.includes("Admin");
	const isUserLoggedIn = user !== null;
	const navigate = useNavigate();

	const [recommendedProducts, setRecommendedProducts] = useState([]);

	async function addToCart() {
		try {
			const response = await fetch(`/api/user/cart/add/${productName}`, {
				method: "POST",
				headers: { Authorization: `Bearer ${token}` },
			});

			if (!response.ok) throw new Error("Failed to add to cart");

			navigate("/cart");
		} catch (error) {
			console.error(error);
			alert("Could not add product to cart.");
		}
	}

	useEffect(() => {
		async function fetchProduct() {
			try {
				const res = await fetch(`/api/products?name=${productName}`);
				const data = await res.json();

				if (!data || !data[0]) {
					setProduct(null);
					return;
				}

				data[0]["category"] = categoryOptions.find((c) => c.id === data[0].category).label;
				setProduct(data[0]);

				const campRes = await fetch(`/api/campaigns`);
				const camps = await campRes.json();

				const map = new Map(camps.map((c) => [c.id, c])); // CampaignDto.Id == productId
				setCampaignByProductId(map);
				setActiveCampaign(map.get(data[0].id) || null);

				const res1 = await fetch(`/api/products/${data[0].id}/recommendations`);
				let recommendations = await res1.json();
				recommendations = recommendations.filter((p) => p.id !== data[0].id);
				setRecommendedProducts(recommendations);
			} catch (err) {
				console.error("Failed to fetch product:", err);
			} finally {
				setLoading(false);
			}
		}

		fetchProduct();
	}, [productName]);

	if (loading) return <p>Loading product...</p>;
	if (!product) return <p>Product not found.</p>;

	return (
		<>
			<div className="product-detail">
				<div className="product-image-container">
					<img src={`/api/images/${product.imageUrl}.png`} alt={product.name} className="detail-image" />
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
						price: activeCampaign ? activeCampaign.discountedPrice : product.price,
						priceBeforeCampaign: activeCampaign ? product.price : -1,
					})}
					{isUserLoggedIn && (
						<button className="b-primary" onClick={addToCart}>
							Add to Cart
						</button>
					)}
					{!isUserLoggedIn && (
						<a href="/login">
							<button className="b-primary">Log in to Add to Cart</button>
						</a>
					)}
					{isUserLoggedIn && isAdmin && (
						<AdminBox>
							<a href={window.location.href.split("?")[0] + "/edit"}>
								<button className="b-secondary">Edit product page</button>
							</a>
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
										const camp = campaignByProductId.get(p.id);
										const isDiscounted = !!camp;
										const displayPrice = isDiscounted ? camp.discountedPrice : p.price;
										const priceBefore = isDiscounted ? p.price : -1;

										return (
												<ProductCard title={p.name} price={displayPrice} priceBeforeCampaign={priceBefore} href={`/product/${productNameToUrl(p.name)}`} description={p.description} img={`../api/images/${p.imageUrl}.png`} />
										);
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
