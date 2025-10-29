import { useContext, useEffect, useState, useRef, useCallback, useMemo } from "react";
import { AuthContext } from "../js/AuthContext";
import { PriceTag } from "../components/PriceTag";
import "./Cart.css";

const Cart = () => {
	const { user, token } = useContext(AuthContext);
	const isUserLoggedIn = !!user;

	const [cart, setCart] = useState([]);
	const [pageError, setPageError] = useState(null);
	const [loading, setLoading] = useState(true);

	const [shipping, setShipping] = useState({
		shippingName: "",
		shippingStreet: "",
		shippingHouseNumber: "",
		shippingLetter: "",
		shippingRegion: "",
		shippingCountry: "",
	});

	const debounceTimers = useRef({});
	const pendingDeltas = useRef({});

	const fetchCartContent = useCallback(async () => {
		if (!isUserLoggedIn) return;
		setLoading(true);
		setPageError(null);
		try {
			const response = await fetch("/api/user/cart/", {
				method: "GET",
				headers: {
					Authorization: `Bearer ${token}`,
					"Content-Type": "application/json",
				},
			});
			if (!response.ok) throw new Error(`Fetch failed: ${response.status}`);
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
			setPageError(error?.message || String(error));
		} finally {
			setLoading(false);
		}
	}, [isUserLoggedIn, token]);

	useEffect(() => {
		fetchCartContent();
	}, [fetchCartContent]);

	const calculateTotal = useMemo(() => cart.reduce((sum, item) => sum + Number(item.unitPrice || 0) * Number(item.quantity || 0), 0), [cart]);

	const updateItemQuantity = (orderLineId, deltaQuantity) => {
		setCart((prevCart) => prevCart.map((item) => (item.id === orderLineId ? (item.quantity + deltaQuantity > 0 ? { ...item, quantity: item.quantity + deltaQuantity } : null) : item)).filter(Boolean));

		pendingDeltas.current[orderLineId] = (pendingDeltas.current[orderLineId] || 0) + deltaQuantity;

		if (debounceTimers.current[orderLineId]) clearTimeout(debounceTimers.current[orderLineId]);

		debounceTimers.current[orderLineId] = setTimeout(async () => {
			const totalDelta = pendingDeltas.current[orderLineId];
			pendingDeltas.current[orderLineId] = 0;
			try {
				const response = await fetch(`/api/user/cart/updateAmount`, {
					method: "POST",
					headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
					body: JSON.stringify({ orderLineId, deltaQuantity: totalDelta }),
					credentials: "include",
				});
				if (!response.ok) throw new Error("Failed to update item quantity.");
				const updated = await response.json();
				setCart((prevCart) => prevCart.map((item) => (item.id === orderLineId ? (updated.quantity > 0 ? { ...item, quantity: updated.quantity } : null) : item)).filter(Boolean));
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

	const isShippingValid = useMemo(() => {
		return !!shipping.shippingName && !!shipping.shippingStreet && !!shipping.shippingHouseNumber && !!shipping.shippingRegion && !!shipping.shippingCountry;
	}, [shipping]);

	const handleCheckout = async () => {
		if (!isShippingValid) {
			alert("Please fill out all required shipping fields.");
			return;
		}
		try {
			const response = await fetch("/api/stripe/create-checkout-session", {
				method: "POST",
				headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
				credentials: "include",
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

	if (!isUserLoggedIn) {
		return (
			<a href="/login">
				<button className="b-primary">Log in to View Cart</button>
			</a>
		);
	}

	if (loading) return <p className="empty-cart">Loading cart…</p>;
	if (pageError)
		return (
			<p className="empty-cart" style={{ color: "#b91c1c" }}>
				Error: {pageError}
			</p>
		);

	return (
		<div className="cart-shell">
			{cart.length === 0 ? (
				<p className="empty-cart">Your cart is empty.</p>
			) : (
				<div className="cart-grid">
					<div className="cart-left">
						<div className="cart-card">
							<div className="cart-card-header">
								<h3 style={{ margin: 0 }}>Cart ({cart.length})</h3>
							</div>

							<div className="cart-table-wrap">
								<table className="cart-table">
									<thead>
										<tr>
											<th>Product</th>
											<th className="right">Unit</th>
											<th className="right">Qty</th>
											<th className="right">Total</th>
											<th className="right" aria-label="Adjust quantity"></th>
										</tr>
									</thead>
									<tbody>
										{cart.map((item, i) => (
											<tr key={item.id} className={i % 2 ? "row-alt" : undefined}>
												<td>{item.productName}</td>
												<td className="right">{PriceTag({ price: item.unitPrice, bold: false })}</td>
												<td className="right">
													<div className="qty-stepper">
														<button className="stepper-btn" onClick={() => updateItemQuantity(item.id, -1)}>
															-
														</button>
														<span className="qty-val">{item.quantity}</span>
														<button className="stepper-btn" onClick={() => updateItemQuantity(item.id, +1)}>
															+
														</button>
													</div>
												</td>
												<td className="right">{PriceTag({ price: item.unitPrice * item.quantity, bold: false })}</td>
												<td className="right">
													<button className="link-danger" onClick={() => updateItemQuantity(item.id, -item.quantity)}>
														Remove
													</button>
												</td>
											</tr>
										))}
									</tbody>
									<tfoot>
										<tr>
											<td colSpan={3} className="grand-total-label">
												Grand Total
											</td>
											<td colSpan={2} className="grand-total-value">
												{PriceTag({ price: calculateTotal })}
											</td>
										</tr>
									</tfoot>
								</table>
							</div>
						</div>

						<div className="cart-card">
							<h3 style={{ marginTop: 0 }}>Shipping Details</h3>
							<form className="shipping-form-grid" onSubmit={(e) => e.preventDefault()}>
								<label>
									<span>Name *</span>
									<input type="text" name="shippingName" placeholder="Hans M. K." value={shipping.shippingName} onChange={handleShippingChange} required />
								</label>
								<label className="col-span-2">
									<span>Street *</span>
									<input type="text" name="shippingStreet" placeholder="Slottsplassen" value={shipping.shippingStreet} onChange={handleShippingChange} required />
								</label>
								<label>
									<span>House No. *</span>
									<input type="text" name="shippingHouseNumber" placeholder="1" value={shipping.shippingHouseNumber} onChange={handleShippingChange} required />
								</label>
								<label>
									<span>Letter</span>
									<input type="text" name="shippingLetter" value={shipping.shippingLetter} onChange={handleShippingChange} />
								</label>
								<label>
									<span>Region *</span>
									<input type="text" name="shippingRegion" placeholder="Oslo" value={shipping.shippingRegion} onChange={handleShippingChange} required />
								</label>
								<label>
									<span>Country *</span>
									<input type="text" name="shippingCountry" placeholder="Norway" value={shipping.shippingCountry} onChange={handleShippingChange} required />
								</label>
							</form>
						</div>
					</div>

					<aside className="cart-aside">
						<div className="cart-card">
							<h3 style={{ marginTop: 0 }}>Order Summary</h3>
							<div className="summary-row">
								<span>Items</span>
								<span>{cart.reduce((s, i) => s + Number(i.quantity || 0), 0)}</span>
							</div>
							<div className="summary-row">
								<span>Subtotal</span>
								<span>{PriceTag({ price: calculateTotal, bold: false })}</span>
							</div>
							<div className="summary-total">
								<span>Total</span>
								<span>{PriceTag({ price: calculateTotal })}</span>
							</div>
							<button className="b-primary w-full" onClick={handleCheckout} disabled={!isShippingValid} title={!isShippingValid ? "Fill shipping details to continue" : undefined}>
								Proceed to Checkout
							</button>
						</div>
					</aside>
				</div>
			)}
		</div>
	);
};

export default Cart;
