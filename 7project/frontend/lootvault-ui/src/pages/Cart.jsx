import { useContext, useEffect, useState } from "react";
import { AuthContext } from "../js/AuthContext";
import { PriceTag } from '../components/PriceTag';
import "./Cart.css";

const Cart = () => {
    const { user, token } = useContext(AuthContext);
    const isUserLoggedIn = !!user;
    const [cart, setCart] = useState([]);

    const fetchCartContent = async () => {
        if (!isUserLoggedIn) return;

        try {
            const response = await fetch("/api/user/cart/", {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });
            const data = await response.json();
            setCart(data.cart?.lines || []);
        } catch (error) {
            console.error("Failed to fetch cart:", error);
        }
    };

    useEffect(() => {
        fetchCartContent();
    }, [isUserLoggedIn, token]);

    const calculateTotal = () => {
        return cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    };

    return (
        <>
            {isUserLoggedIn ? (
                <>
                    {cart.length > 0 ? (
                        <div className="cart-container">
                            <table className="cart-table">
                                <thead>
                                    <tr>
                                        <th>Product</th>
                                        <th>Unit Price</th>
                                        <th>Quantity</th>
                                        <th>Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {cart.map((item) => (
                                        <tr key={item.id}>
                                            <td>{item.productName}</td>
                                            <td>{PriceTag({ price: item.unitPrice, bold: false })}</td>
                                            <td>{item.quantity}</td>
                                            <td>{PriceTag({ price: item.unitPrice * item.quantity, bold: false })}</td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot>
                                    <tr>
                                        <td colSpan="3" className="grand-total-label">
                                            Grand Total:
                                        </td>
                                        <td className="grand-total-value">{PriceTag({ price: calculateTotal() })}</td>
                                    </tr>
                                </tfoot>
                            </table>
                            <button
                                className="b-primary"
                                onClick={() => alert("Proceeding to checkout...")}
                            >
                                Proceed to Checkout
                            </button>
                        </div>
                    ) : (
                        <p className="empty-cart">Your cart is empty.</p>
                    )}
                </>
            ) : (
                <a href="/login">
                    <button className="b-primary">Log in to View Cart</button>
                </a>
            )}
        </>
    );
};

export default Cart;
