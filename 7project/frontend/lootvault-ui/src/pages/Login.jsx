import { useContext, useState } from "react"
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../js/AuthContext";
import { Link } from "react-router-dom";

const Login = () => {
    const { login } = useContext(AuthContext);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const navigate = useNavigate();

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
                <button type="submit">Login</button>
                {error && <p className="error">{error.error}</p>}
            </form>

            <div className="auth-footer">
                <p>Don't have an account?
                    <Link className="auth-link" to="/register">Register</Link>
                </p>
            </div>
        </div>
    );
}
export default Login;
