import { useContext, useEffect, useState } from "react";
import { AuthContext } from "../js/AuthContext";
import { PriceTag } from '../components/PriceTag';
import "./Cart.css"; // reuse the same table/button styles

// TODO: Change how the orderstatus is handled
// e.g. of values that we can expect:
/*
id	"B352-06BC"
orderReceivedTime	"2025-10-28T22:05:31.948292Z"
status	"PaymentPending"
totalAmount	79.96
userId	null
*/

// TODO: Check why userId is null

// TODO: Add page order

const User = () => {
    const { user, token } = useContext(AuthContext);
    const [orders, setOrders] = useState([]);
    const isUserLoggedIn = !!user;
    const orderStatusMap = {
        1: "Payment Received",        // PaymentReceived
        2: "Payment Pending",         // PaymentPending
        3: "Shipped",                 // Shipped
        4: "Complete",                // Complete
        5: "Error / Issue",           // Broken
    };

    useEffect(() => {
        async function fetchOrders() {
            try {
                const res = await fetch('/api/user/orders', {
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    }
                });
                const data = await res.json();
                setOrders(data);
            } catch (err) {
                console.error("Failed to fetch orders:", err);
            }
        }

        fetchOrders();
    }, [token]);

    if (!isUserLoggedIn) {
        return (
            <a href="/login">
                <button className="b-primary">Log in to view orders</button>
            </a>
        );
    }

    if (!orders.length) {
        return <p className="empty-cart">You have no orders yet.</p>; // reuse empty-cart style
    }

    return (
        <div className="cart-container">
            <table className="cart-table">
                <thead>
                    <tr>
                        <th>Order ID</th>
                        <th>Status</th>
                        <th>Received Time</th>
                        <th>Total</th>
                        <th>Items</th>
                    </tr>
                </thead>
                <tbody>
                    {orders.map(order => (
                        <tr key={order.id}>
                            <td><code>{order.id}</code></td>
                            <td>{orderStatusMap[order.status] || "Unknown"}</td>
                            <td>{new Date(order.orderReceivedTime).toLocaleString()}</td>
                            <td>{PriceTag({ price: order.totalAmount, bold: false })}</td>
                            <td>
                                {order.lines.map((line, idx) => (
                                    <div key={idx}>
                                        <p>{line.productName}{line.quantity > 1 && <span>&nbsp;({line.quantity})</span>}</p>
                                    </div>
                                ))}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default User;
