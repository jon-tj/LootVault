import { useContext, useEffect, useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { AuthContext } from "../js/AuthContext";
import { PriceTag } from "../components/PriceTag";
import "./Cart.css";

const stripePromise = loadStripe(
    "pk_test_51S8K29LTYFCETkJf6ZnaFgERCsyI1773vQwdvPxjab0bVNaFkqXsXiDgpWj8YoJK94F4WZBwzwq3peuomLWJDF3f00R168Dq6h"
); // Replace with your public key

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
        return cart.reduce(
            (sum, item) => sum + item.unitPrice * item.quantity,
            0
        );
    };

    const updateItemQuantity = async (orderLineId, deltaQuantity) => {
        try {
            const response = await fetch(`/api/user/cart/updateAmount`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ orderLineId, deltaQuantity }),
            });

            if (!response.ok) {
                throw new Error("Failed to remove item from cart");
            }

            // Update UI immediately after successful removal
            setCart((prevCart) => prevCart.filter((item) => item.id !== orderLineId));
        } catch (error) {
            console.error(error);
            alert("Failed to remove item from cart.");
        }
    };

    const handleCheckout = async () => {
        try {
            const response = await fetch("/api/stripe/create-checkout-session", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    items: cart.map((item) => ({
                        productName: item.productName || "Unnamed Product",
                        unitPrice: item.unitPrice,
                        quantity: item.quantity,
                    })),
                    successUrl: window.location.origin + "/success",
                    cancelUrl: window.location.origin + "/cancel",
                }),
            });

            if (!response.ok)
                throw new Error("Failed to create checkout session");

            const data = await response.json();
            window.location.href = data.url; // redirect user to Stripe Checkout
        } catch (error) {
            console.error(error);
            alert("Failed to create checkout session");
        }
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
                                        <th></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {cart.map((item) => (
                                        <tr key={item.id}>
                                            <td>{item.productName}</td>
                                            <td>{PriceTag({ price: item.unitPrice, bold: false })}</td>
                                            <td>{item.quantity}</td>
                                            <td>
                                                {PriceTag({
                                                    price: item.unitPrice * item.quantity,
                                                    bold: false,
                                                })}
                                            </td>
                                            <td>
                                                <button
                                                    className="b-secondary b-round"
                                                    onClick={() => updateItemQuantity(item.id, -1)}
                                                >
                                                    -
                                                </button>
                                                <button
                                                    className="b-secondary b-round"
                                                    onClick={() => updateItemQuantity(item.id, +1)}
                                                >
                                                    +
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot>
                                    <tr>
                                        <td colSpan="3" className="grand-total-label">
                                            Grand Total:
                                        </td>
                                        <td className="grand-total-value">
                                            {PriceTag({ price: calculateTotal() })}
                                        </td>
                                    </tr>
                                </tfoot>
                            </table>
                            <button className="b-primary" onClick={handleCheckout}>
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
