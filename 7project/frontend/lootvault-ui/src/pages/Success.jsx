import { useContext, useEffect, useCallback } from "react";
import confetti from "canvas-confetti";
import { AuthContext } from "../js/AuthContext";
import "./Cart.css";

const Success = () => {
    const { user, token } = useContext(AuthContext);
    const isUserLoggedIn = !!user;

    const clearCart = useCallback(async () => {
        if (!isUserLoggedIn) return;

        try {
            await fetch("/api/user/cart/markPending", {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });
        } catch (error) {
            console.error("Failed to mark cart as pending:", error);
        }
    }, [isUserLoggedIn, token]);

    useEffect(() => {
        clearCart();

        // Trigger confetti once on page load
        const duration = 1.5 * 1000; // 3 seconds
        const end = Date.now() + duration;

        (function frame() {
            // Fire fewer particles but with more power
            confetti({
                particleCount: 3,
                startVelocity: 60, // higher initial velocity
                angle: 60,
                spread: 60,
                origin: { x: 0 },
            });
            confetti({
                particleCount: 3,
                startVelocity: 60,
                angle: 120,
                spread: 60,
                origin: { x: 1 },
            });

            if (Date.now() < end) {
                requestAnimationFrame(frame);
            }
        })();
    }, [clearCart]);

    return (
        <div className="success-page">
            <h2>🎉 Success!</h2>
            <p>Your order has been received and will be handled shortly!</p>
        </div>
    );
};

export default Success;
