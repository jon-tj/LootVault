import React, { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";

const VerifyEmail = () => {
	const [searchParams] = useSearchParams();
	const navigate = useNavigate();

	const [status, setStatus] = useState("idle"); // idle | loading | success | error
	const [message, setMessage] = useState("");

	useEffect(() => {
		const userId = searchParams.get("userId");
		const token = searchParams.get("token");

		if (!userId || !token) {
			setStatus("error");
			setMessage("This verification link is invalid. Please use the link from your email or request a new one.");
			return;
		}

		const verify = async () => {
			setStatus("loading");
			try {
				const res = await fetch(`/api/auth/confirm-email?userId=${encodeURIComponent(userId)}&token=${encodeURIComponent(token)}`);

				const data = await res.json().catch(() => ({}));
				console.log("confirm-email response:", res.status, data);

				if (res.ok) {
					setStatus("success");
					setMessage(data.message || "Email confirmed.");
				} else {
					setStatus("error");
					const backendMsg = data?.error || data?.message;
					setMessage(backendMsg || "This verification link is invalid, expired, or has already been used. Please request a new verification email.");
				}
			} catch (err) {
				console.error(err);
				setStatus("error");
				setMessage("Something went wrong while verifying your email. Please try again.");
			}
		};

		verify();
	}, [searchParams]);

	const handleGoToLogin = () => {
		navigate("/login");
	};

	const isLoading = status === "loading";
	const isSuccess = status === "success";
	const isError = status === "error";

	return (
		<section style={styles.container}>
			<div style={styles.card}>
				<header style={styles.header}>
					<h1 style={styles.title}>Verify your email</h1>
					<p style={styles.subtitle}>We’re confirming your email address. This only takes a moment.</p>
				</header>

				<div style={styles.content}>
					{isLoading && <p style={styles.bodyText}>Hold on while we verify your email link…</p>}

					{isSuccess && (
						<>
							<div style={styles.alertSuccess} role="status">
								<p style={styles.alertText}>{message || "Email confirmed."}</p>
							</div>
							<p style={styles.bodyText}>Your account is now ready. You can continue to the login page and sign in using your credentials.</p>
						</>
					)}

					{isError && (
						<>
							<div style={styles.alertError} role="alert">
								<p style={styles.alertText}>{message}</p>
							</div>
							<p style={styles.bodyTextMuted}>If the link has expired or you&apos;ve already used it, request a new verification email by logging in or contacting support.</p>
						</>
					)}

					{status === "idle" && <p style={styles.bodyText}>Preparing to verify your email link…</p>}
				</div>

				<footer style={styles.footer}>
					{(isSuccess || isError) && (
						<button type="button" onClick={handleGoToLogin} style={styles.primaryBtn}>
							Back to login
						</button>
					)}
				</footer>
			</div>
		</section>
	);
};

const styles = {
	container: {
		maxWidth: 600,
		margin: "40px auto",
		padding: 20,
		boxSizing: "border-box",
		fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
	},
	card: {
		background: "#ffffff",
		borderRadius: 12,
		border: "1px solid #e5e7eb",
		boxShadow: "0 20px 40px rgba(15, 23, 42, 0.08)",
		padding: 24,
		boxSizing: "border-box",
	},
	header: {
		marginBottom: 16,
	},
	title: {
		margin: 0,
		fontSize: 22,
		fontWeight: 600,
		color: "#0f172a",
	},
	subtitle: {
		margin: "6px 0 0",
		fontSize: 14,
		color: "#6b7280",
	},
	content: {
		marginTop: 12,
	},
	bodyText: {
		margin: "10px 0 0",
		fontSize: 14,
		color: "#111827",
	},
	bodyTextMuted: {
		margin: "8px 0 0",
		fontSize: 13,
		color: "#6b7280",
	},
	alertSuccess: {
		padding: "10px 12px",
		borderRadius: 8,
		border: "1px solid #bbf7d0",
		background: "#ecfdf5",
		color: "#14532d",
	},
	alertError: {
		padding: "10px 12px",
		borderRadius: 8,
		border: "1px solid #fecaca",
		background: "#fef2f2",
		color: "#b91c1c",
	},
	alertText: {
		margin: 0,
		fontSize: 14,
	},
	footer: {
		marginTop: 20,
		display: "flex",
		alignItems: "center",
		justifyContent: "flex-start",
		gap: 8,
	},
	primaryBtn: {
		padding: "10px 18px",
		borderRadius: 9999,
		border: "none",
		background: "#2563eb",
		color: "#ffffff",
		cursor: "pointer",
		fontSize: 14,
		fontWeight: 500,
	},
	linkBtn: {
		border: "none",
		background: "transparent",
		padding: 0,
		color: "#2563eb",
		cursor: "pointer",
		fontSize: 14,
		textDecoration: "underline",
	},
};

export default VerifyEmail;
