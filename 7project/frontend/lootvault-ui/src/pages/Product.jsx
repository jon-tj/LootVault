import { useContext } from "react";
import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { AuthContext } from "../js/AuthContext";
import AdminBox from "../components/AdminBox";

const Product = () => {
    const { user, token, logout } = useContext(AuthContext);
    const { productName } = useParams(); // read from URL
    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const isAdmin = user?.roles.includes("Admin");
    const isUserLoggedIn = user !== null;

    async function addToCart() {
        fetch(`/api/user/cart/add/${productName}`, { method: "POST", headers: { Authorization: `Bearer ${token}` } })
    }

    useEffect(() => {
        async function fetchProduct() {
            try {
                // Example API endpoint - adjust to your backend
                const res = await fetch(`/api/products?name=${productName}`);
                const data = await res.json();
                setProduct(data[0]);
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
        <div className="product-detail">
            <div className="product-image-container">
                <img
                    src={`/api/images/${product.imageUrl}.png`}
                    alt={product.name}
                    className="detail-image"
                />
            </div>

            <div className="product-info">
                <h2>{product.name}</h2>
                <p>{product.description}</p>
                <p className="price">{product.price}<span>&nbsp;kr</span></p>
                {isUserLoggedIn && (
                    <button className="add-to-cart" onClick={addToCart}>Add to Cart</button>
                )}
                {!isUserLoggedIn && (
                    <a href="/login">
                        <button className="add-to-cart">Log in to Add to Cart</button>
                    </a>
                )}
                {isUserLoggedIn && isAdmin && (
                    <AdminBox>
                        <a href={window.location.href.split("?")[0] + "/edit"}>
                            <button className="add-to-cart">Edit product page</button>
                        </a>
                    </AdminBox>
                )}
            </div>
        </div>
    );
}

export default Product;