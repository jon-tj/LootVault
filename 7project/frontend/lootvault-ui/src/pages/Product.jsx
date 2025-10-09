import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";

const Product = () => {
    const { productName } = useParams(); // read from URL
    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);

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
                <button className="add-to-cart">Add to Cart</button>
            </div>
        </div>
    );
}

export default Product;