import { useContext, useState } from "react"
import { Navigate, useNavigate, Link } from "react-router-dom";
import { AuthContext } from "../js/AuthContext";

const Login = () => {
    const { login, user, isAuthenticated } = useContext(AuthContext);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const navigate = useNavigate();

    if (isAuthenticated || user) return <Navigate to="/" replace />; // Redirect if already logged in

    const adminLogin = () => {
        setEmail("Admin69@lootvault.com");
        setPassword("Admin69@lootvault.com");
        setTimeout(() => {
            document.getElementById("loginButton").click();
        }, 30);
    }

    const perBobLogin = () => {
        setEmail("PerBob69@PerBob.com");
        setPassword("PerBob69@PerBob.com");
        setTimeout(() => {
            document.getElementById("loginButton").click();
        }, 30);
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        try {
            const res = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password })
            });

            if (!res.ok) {
                const text = await res.json();
                setError(text || "Login failed");
                return;
            }

            const data = await res.json();

            // Example: save token in localStorage
            login(data.token);
            navigate("/");
        } catch (err) {
            setError("Network error");
        }
    }

    return (
        <div className="auth-container">
            <h2>Login</h2>
            <form onSubmit={handleSubmit}>
                <input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />
                <input
                    type="password"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                />
                <button type="submit" className="b-primary" id="loginButton">Login</button>
                {typeof error === "string" ? error : error?.error ?? "Something went wrong"}
            </form>

            <button className="b-secondary" onClick={perBobLogin} style={{ marginTop: "10px" }}>
                Ola nordmann Login (Test)
            </button>

            <button className="b-secondary" onClick={adminLogin} style={{ marginTop: "10px" }}>
                Admin Login (Test)
            </button>

            <div className="auth-footer">
                <p>Don't have an account?&nbsp;
                    <Link className="auth-link" to="/register">Register</Link>
                </p>
            </div>
        </div>
    );
}
export default Login;
