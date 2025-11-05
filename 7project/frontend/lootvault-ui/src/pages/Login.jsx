import { useContext, useState } from "react";
import { Navigate, useNavigate, Link } from "react-router-dom";
import { AuthContext } from "../js/AuthContext";

const Login = () => {
	const { login, user, isAuthenticated } = useContext(AuthContext);
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");
	const [resendStatus, setResendStatus] = useState("");
	const [resendMessage, setResendMessage] = useState("");
	const navigate = useNavigate();

	if (isAuthenticated || user) return <Navigate to="/" replace />; // Redirect if already logged in

	const adminLogin = () => {
		setEmail("Admin69@lootvault.com");
		setPassword("Admin69@lootvault.com");
		setTimeout(() => {
			document.getElementById("loginButton").click();
		}, 30);
	};

	const perBobLogin = () => {
		setEmail("PerBob69@PerBob.com");
		setPassword("PerBob69@PerBob.com");
		setTimeout(() => {
			document.getElementById("loginButton").click();
		}, 30);
	};

	const handleSubmit = async (e) => {
		e.preventDefault();
		setError("");
		setResendStatus("");
		setResendMessage("");

		try {
			const res = await fetch("/api/auth/login", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ email, password }),
			});

			if (!res.ok) {
				const text = await res.json().catch(() => ({}));
				setError(text || "Login failed");
				return;
			}

			const data = await res.json();
			login(data.token);
			navigate("/");
		} catch {
			setError("Network error");
		}
	};

	const handleResendVerification = async () => {
		setResendStatus("");
		setResendMessage("");

		if (!email) {
			setResendStatus("error");
			setResendMessage("Please enter your email above first.");
			return;
		}

		try {
			setResendStatus("loading");

			const res = await fetch("/api/auth/resend-confirmation", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ email }),
			});

			const data = await res.json().catch(() => ({}));

			if (res.ok) {
				setResendStatus("success");
				setResendMessage(data.message || "Verification email sent. Please check your inbox.");
			} else {
				setResendStatus("error");
				setResendMessage(data.error || "Could not resend verification email.");
			}
		} catch {
			setResendStatus("error");
			setResendMessage("Network error while resending verification email.");
		}
	};

	const errorMessage = typeof error === "string" ? error : error?.error;
	const shouldOfferResend = errorMessage && /not confirmed/i.test(errorMessage);

	return (
		<div className="auth-container">
			<header style={styles.header}>
				<h2 style={styles.title}>Welcome back</h2>
				<p style={styles.subtitle}>Log in to manage your loot and continue where you left off.</p>
			</header>

			<form onSubmit={handleSubmit} style={styles.form}>
				<label style={styles.label}>
					<span style={styles.labelText}>Email</span>
					<input type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required style={styles.input} />
				</label>

				<label style={styles.label}>
					<span style={styles.labelText}>Password</span>
					<input type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required style={styles.input} />
				</label>

				<button type="submit" className="b-primary" id="loginButton" style={styles.primaryBtn}>
					Login
				</button>

				{errorMessage && <p style={styles.errorText}>{errorMessage || "Something went wrong"}</p>}

				{shouldOfferResend && (
					<div style={styles.resendBox}>
						<p style={styles.resendText}>It looks like your email isn&apos;t verified yet. You can resend the verification email:</p>
						<button type="button" onClick={handleResendVerification} disabled={resendStatus === "loading"} className="b-secondary" style={styles.secondaryBtn}>
							{resendStatus === "loading" ? "Resending..." : "Resend verification email"}
						</button>
						{resendStatus === "success" && <p style={styles.successText}>{resendMessage}</p>}
						{resendStatus === "error" && <p style={styles.errorTextInline}>{resendMessage}</p>}
					</div>
				)}
			</form>

			<div style={styles.divider}>
				<span style={styles.dividerLine} />
				<span style={styles.dividerLabel}>Quick demo logins</span>
				<span style={styles.dividerLine} />
			</div>

			<div style={styles.demoButtonsRow}>
				<button className="b-secondary" onClick={perBobLogin} style={styles.outlineBtn}>
					Ola Nordmann (Test)
				</button>

				<button className="b-secondary" onClick={adminLogin} style={styles.outlineBtn}>
					Admin (Test)
				</button>
			</div>

			<div className="auth-footer" style={styles.footer}>
				<p style={styles.footerText}>
					Don&apos;t have an account?{" "}
					<Link to="/register" className="auth-link" style={styles.footerLink}>
						Register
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
		fontSize: 14,
		fontWeight: 500,
	},
	secondaryBtn: {
		marginTop: 6,
		borderRadius: 9999,
		fontSize: 13,
	},
	outlineBtn: {
		flex: 1,
		borderRadius: 9999,
		fontSize: 13,
	},
	errorText: {
		marginTop: 6,
		fontSize: 13,
		color: "#b91c1c",
	},
	errorTextInline: {
		marginTop: 4,
		fontSize: 12,
		color: "#b91c1c",
	},
	successText: {
		marginTop: 4,
		fontSize: 12,
		color: "#15803d",
	},
	resendBox: {
		marginTop: 6,
		padding: "8px 10px",
		background: "#f9fafb",
		borderRadius: 10,
		border: "1px dashed #e5e7eb",
	},
	resendText: {
		margin: 0,
		fontSize: 12,
		color: "#4b5563",
	},
	divider: {
		marginTop: 16,
		display: "flex",
		alignItems: "center",
		gap: 8,
	},
	dividerLine: {
		flex: 1,
		height: 1,
		background: "#e5e7eb",
	},
	dividerLabel: {
		fontSize: 11,
		color: "#9ca3af",
		textTransform: "uppercase",
		letterSpacing: "0.08em",
	},
	demoButtonsRow: {
		marginTop: 8,
		display: "flex",
		gap: 8,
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

export default Login;
