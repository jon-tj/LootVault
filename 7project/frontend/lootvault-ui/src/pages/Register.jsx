import { useState, useContext } from "react";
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
				body: JSON.stringify({ email, password }),
			});

			if (!res.ok) {
				const text = await res.json().catch(() => ({}));
				setError(text || "Registration failed");
				return;
			}

			navigate("/login");
		} catch {
			setError("Network error");
		}
	};

	const errorMessage = typeof error === "string" ? error : error?.error;

	return (
		<div className="auth-container">
			<header style={styles.header}>
				<h2 style={styles.title}>Create an account</h2>
				<p style={styles.subtitle}>Sign up to start building your loot collection. We&apos;ll send a verification email to confirm it&apos;s really you.</p>
			</header>

			<form onSubmit={handleSubmit} style={styles.form}>
				<label style={styles.label}>
					<span style={styles.labelText}>Email</span>
					<input type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required style={styles.input} />
				</label>

				<label style={styles.label}>
					<span style={styles.labelText}>Password</span>
					<input type="password" placeholder="Choose a strong password" value={password} onChange={(e) => setPassword(e.target.value)} required style={styles.input} />
				</label>

				<label style={styles.label}>
					<span style={styles.labelText}>Confirm password</span>
					<input type="password" placeholder="Repeat your password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required style={styles.input} />
				</label>

				<button type="submit" style={styles.primaryBtn}>
					Register
				</button>

				{errorMessage && <p style={styles.errorText}>{errorMessage || "Something went wrong"}</p>}

				<p style={styles.helperText}>After registering, check your inbox for a verification email. You&apos;ll need to confirm your email before logging in.</p>
			</form>

			<div className="auth-footer" style={styles.footer}>
				<p style={styles.footerText}>
					Already have an account?{" "}
					<Link to="/login" className="auth-link" style={styles.footerLink}>
						Login
					</Link>
				</p>
			</div>
		</div>
	);
};

const styles = {
	header: {
		marginBottom: 12,
	},
	title: {
		margin: 0,
		fontSize: 24,
		fontWeight: 600,
		color: "#0f172a",
	},
	subtitle: {
		margin: "4px 0 0",
		fontSize: 14,
		color: "#6b7280",
	},
	form: {
		display: "flex",
		flexDirection: "column",
		gap: 12,
		marginTop: 4,
	},
	label: {
		display: "flex",
		flexDirection: "column",
		gap: 4,
	},
	labelText: {
		fontSize: 13,
		fontWeight: 500,
		color: "#374151",
	},
	input: {
		padding: "9px 11px",
		borderRadius: 10,
		border: "1px solid #d1d5db",
		fontSize: 14,
		outline: "none",
		boxSizing: "border-box",
	},
	primaryBtn: {
		marginTop: 6,
		padding: "10px 14px",
		borderRadius: 9999,
		border: "none",
		background: "#2563eb",
		color: "#ffffff",
		cursor: "pointer",
		fontSize: 14,
		fontWeight: 500,
	},
	errorText: {
		marginTop: 6,
		fontSize: 13,
		color: "#b91c1c",
	},
	helperText: {
		marginTop: 8,
		fontSize: 12,
		color: "#6b7280",
	},
	footer: {
		marginTop: 16,
		textAlign: "center",
	},
	footerText: {
		margin: 0,
		fontSize: 13,
		color: "#6b7280",
	},
	footerLink: {
		color: "#2563eb",
		fontWeight: 500,
	},
};

export default Register;
