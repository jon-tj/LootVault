import { useContext, useEffect, useState, useRef, useCallback, useMemo } from "react";
import { AuthContext } from "../js/AuthContext";
import { PriceTag } from "../components/PriceTag";
import "./Cart.css";

const Cart = () => {
    const { user, token } = useContext(AuthContext);
    const isUserLoggedIn = !!user;
    const [cart, setCart] = useState([]);
    const [shipping, setShipping] = useState({
        shippingName: "",
        shippingStreet: "",
        shippingHouseNumber: "",
        shippingLetter: "",
        shippingRegion: "",
        shippingCountry: "",
    });

    const fetchCartContent = useCallback(async () => {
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
            setShipping({
                shippingName: data.cart?.shippingName ?? "",
                shippingStreet: data.cart?.shippingStreet ?? "",
                shippingHouseNumber: data.cart?.shippingHouseNumber ?? "",
                shippingLetter: data.cart?.shippingLetter ?? "",
                shippingRegion: data.cart?.shippingRegion ?? "",
                shippingCountry: data.cart?.shippingCountry ?? "",
            });
            setCart(data.cart?.lines ?? []);
        } catch (error) {
            console.error("Failed to fetch cart:", error);
        }
    }, [isUserLoggedIn, token]);

    useEffect(() => {
        fetchCartContent();
    }, [fetchCartContent]);

    // replaced with useMemo - optimize performance by memoizing (caching) the result of an expensive calculation
    const calculateTotal = useMemo(() => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0), [cart]);

    const debounceTimers = useRef({});
    const pendingDeltas = useRef({});

    const updateItemQuantity = (orderLineId, deltaQuantity) => {
        setCart((prevCart) =>
            prevCart
                .map((item) =>
                    item.id === orderLineId
                        ? item.quantity + deltaQuantity > 0
                            ? { ...item, quantity: item.quantity + deltaQuantity }
                            : null
                        : item
                )
                .filter(Boolean)
        );

        pendingDeltas.current[orderLineId] =
            (pendingDeltas.current[orderLineId] || 0) + deltaQuantity;

        if (debounceTimers.current[orderLineId]) {
            clearTimeout(debounceTimers.current[orderLineId]);
        }

        debounceTimers.current[orderLineId] = setTimeout(async () => {
            const totalDelta = pendingDeltas.current[orderLineId];
            pendingDeltas.current[orderLineId] = 0;

            try {
                const response = await fetch(`/api/user/cart/updateAmount`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ orderLineId, deltaQuantity: totalDelta }),
                });

                if (!response.ok) throw new Error("Failed to update item quantity.");

                const updatedItem = await response.json();

                setCart((prevCart) =>
                    prevCart
                        .map((item) =>
                            item.id === orderLineId
                                ? updatedItem.quantity > 0
                                    ? { ...item, quantity: updatedItem.quantity }
                                    : null
                                : item
                        )
                        .filter(Boolean)
                );
            } catch (error) {
                console.error(error);
                alert("Failed to update item quantity.");
            }
        }, 300);
    };

    const handleShippingChange = (e) => {
        const { name, value } = e.target;
        setShipping((prev) => ({ ...prev, [name]: value }));
    };

    const handleCheckout = async () => {
        // Validate required fields
        if (!shipping.shippingName || !shipping.shippingStreet || !shipping.shippingHouseNumber || !shipping.shippingRegion || !shipping.shippingCountry) {
            alert("Please fill out all required shipping fields.");
            return;
        }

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
                    ...shipping,
                    successUrl: window.location.origin + "/success",
                    cancelUrl: window.location.origin + "/cancel",
                }),
            });

            if (!response.ok) throw new Error("Failed to create checkout session");

            const data = await response.json();
            window.location.href = data.url;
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
                            <h3>Cart</h3>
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
                                        <td colSpan="2" className="grand-total-value">
                                            {PriceTag({ price: calculateTotal })}
                                        </td>
                                    </tr>
                                </tfoot>
                            </table>

                            <h3>Shipping Details</h3>
                            <form className="shipping-form">
                                <label>
                                    Name<span style={{ color: "red" }}>*</span>
                                    <input
                                        type="text"
                                        name="shippingName"
                                        placeholder="Hans M. K."
                                        value={shipping.shippingName}
                                        onChange={handleShippingChange}
                                        required
                                    />
                                </label>
                                <label>
                                    Street<span style={{ color: "red" }}>*</span>
                                    <input
                                        type="text"
                                        name="shippingStreet"
                                        placeholder="Slottsplassen"
                                        value={shipping.shippingStreet}
                                        onChange={handleShippingChange}
                                        required
                                    />
                                </label>
                                <label>
                                    House Number<span style={{ color: "red" }}>*</span>
                                    <input
                                        type="text"
                                        placeholder="1"
                                        name="shippingHouseNumber"
                                        value={shipping.shippingHouseNumber}
                                        onChange={handleShippingChange}
                                        required
                                    />
                                </label>
                                <label>
                                    Letter
                                    <input
                                        type="text"
                                        name="shippingLetter"
                                        value={shipping.shippingLetter}
                                        onChange={handleShippingChange}
                                    />
                                </label>
                                <label>
                                    Region<span style={{ color: "red" }}>*</span>
                                    <input
                                        type="text"
                                        name="shippingRegion"
                                        placeholder="Oslo"
                                        value={shipping.shippingRegion}
                                        onChange={handleShippingChange}
                                        required
                                    />
                                </label>
                                <label>
                                    Country<span style={{ color: "red" }}>*</span>
                                    <input
                                        type="text"
                                        name="shippingCountry"
                                        placeholder="Norway"
                                        value={shipping.shippingCountry}
                                        onChange={handleShippingChange}
                                        required
                                    />
                                </label>
                            </form>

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
            )
            }
        </>
    );
};

export default Cart;
