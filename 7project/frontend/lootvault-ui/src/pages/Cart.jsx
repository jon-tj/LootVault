import { useContext } from "react";
import { AuthContext } from "../js/AuthContext";
import { useEffect, useState } from "react";

const Cart = () => {
    const { user, token } = useContext(AuthContext);
    const isUserLoggedIn = user !== null;
    const [cart, setCart] = useState(true);

    async function fetchCartContent() {
        console.log("Fetching cart")
        if (!isUserLoggedIn) return;
        fetch(`/api/user/cart/`, { method: "GET", headers: { Authorization: `Bearer ${token}` } })
            .then(r => {
                console.log(r)
            })//.then(r=>)
    }

    useEffect(() => {
        fetchCartContent();
    });

    return <>
        {isUserLoggedIn && (
            <>

            </>
        )}

        {!isUserLoggedIn && (
            <a href="/login">
                <button className="add-to-cart">Log in to View Cart</button>
            </a>
        )}

    </>
};
export default Cart;
