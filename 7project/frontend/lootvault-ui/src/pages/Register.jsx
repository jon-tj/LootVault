import { useState,useContext,useEffect } from "react";
import { useNavigate, Navigate, Link } from "react-router-dom";
import { AuthContext } from "../js/AuthContext";

const Register = () => {
    const { user, isAuthenticated } = useContext(AuthContext);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [error, setError] = useState("");
    const navigate = useNavigate();

    if (isAuthenticated || user) return <Navigate to="/" replace />; // Redirect if already logged in

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (password !== confirm) {
            setError("Passwords do not match");
            return;
        }

        try {
            const res = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password })
            })

            if (!res.ok) {
                const text = await res.json();
                setError(text || "Registration failed");
                return;
            }

            navigate("/login");
        } catch {
            setError("Network error");
        }
    }

    return (
        <div className="auth-container">
            <h2>Register</h2>
            <form onSubmit={handleSubmit}>
                <input type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />
                <input type="password"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                />
                <input type="password"
                    placeholder="Confirm Password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    required
                />
                <button type="submit">Register</button>
                {typeof error === "string" ? error : error?.error ?? "Something went wrong"}
            </form>

            <div className="auth-footer">
                <p>Already have an account? <Link className="auth-link" to="/login">Login</Link></p>
            </div>
        </div>
    )
}

export default Register;
