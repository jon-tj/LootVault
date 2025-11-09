import { useEffect, useMemo, useState, useContext } from "react";
import { AuthContext } from "../js/AuthContext";
import { useAuthHeaders, useSort } from "../admin/shared";

const ADMIN_ROLE = "Admin";

// same decoder you used in ProductReviewContainer
const decodeJwt = (token) => {
	try {
		const base64Url = token.split(".")[1];
		const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
		const jsonPayload = decodeURIComponent(
			atob(base64)
				.split("")
				.map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
				.join("")
		);
		return JSON.parse(jsonPayload);
	} catch {
		return null;
	}
};

const AdminUsers = () => {
	const { token } = useContext(AuthContext);
	const headers = useAuthHeaders();

	const [users, setUsers] = useState([]);
	const [availableRoles, setAvailableRoles] = useState([]);
	const [loading, setLoading] = useState(true);
	const [pageError, setPageError] = useState(null);
	const [actionError, setActionError] = useState(null);

	const [search, setSearch] = useState("");
	const [roleFilter, setRoleFilter] = useState("all"); // all | admins | non-admins
	const [emailFilter, setEmailFilter] = useState("all"); // all | verified | unverified

	const [rolePickerUser, setRolePickerUser] = useState(null); // user object when modal is open
	const [currentUserId, setCurrentUserId] = useState(null);
	const [roleSearch, setRoleSearch] = useState("");

	const { sort, toggleSort, arrow } = useSort({ key: "email", dir: "asc" });

	// decode current user id from JWT
	useEffect(() => {
		if (!token) {
			setCurrentUserId(null);
			return;
		}
		const decoded = decodeJwt(token);
		if (decoded?.nameid) setCurrentUserId(decoded.nameid);
		else if (decoded?.sub) setCurrentUserId(decoded.sub);
	}, [token]);

	useEffect(() => {
		if (!token) return;
		loadAll();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [token]);

	async function loadAll() {
		setLoading(true);
		setPageError(null);
		try {
			const [uRes, rRes] = await Promise.all([fetch("/api/admin/users", { headers, credentials: "include" }), fetch("/api/admin/users/roles", { headers, credentials: "include" })]);

			if (!uRes.ok) throw new Error(`Failed to load users: ${uRes.status}`);

			const usersJson = await uRes.json();

			// Try to get roles from the API
			let rolesFromApi = [];
			if (rRes.ok) {
				try {
					rolesFromApi = await rRes.json();
				} catch (e) {
					console.warn("Failed to parse roles response", e);
				}
			} else {
				console.warn("Roles endpoint failed with status", rRes.status);
			}

			// Discover any roles already assigned to users
			const discoveredRoles = Array.from(new Set((usersJson || []).flatMap((u) => u.roles || [])));

			// Fallback based on your UserRoles enum
			const enumDefaults = ["Admin", "Guest"];

			// Final available list: API roles if present, otherwise discovered+defaults
			const finalRoles = Array.isArray(rolesFromApi) && rolesFromApi.length ? rolesFromApi : Array.from(new Set([...discoveredRoles, ...enumDefaults]));

			setUsers(usersJson || []);
			setAvailableRoles(finalRoles);
		} catch (e) {
			console.error(e);
			setPageError(e?.message || String(e));
		} finally {
			setLoading(false);
		}
	}

	const filtered = useMemo(() => {
		const txt = (search || "").trim().toLowerCase();

		return (users || []).filter((u) => {
			const isAdmin = (u.roles || []).includes(ADMIN_ROLE);
			const isVerified = !!u.emailConfirmed;

			if (roleFilter === "admins" && !isAdmin) return false;
			if (roleFilter === "non-admins" && isAdmin) return false;

			if (emailFilter === "verified" && !isVerified) return false;
			if (emailFilter === "unverified" && isVerified) return false;

			if (!txt) return true;
			const email = (u.email || "").toLowerCase();
			const rolesStr = (u.roles || []).join(", ").toLowerCase();
			return email.includes(txt) || rolesStr.includes(txt);
		});
	}, [users, search, roleFilter, emailFilter]);

	const sorted = useMemo(() => {
		const arr = [...filtered];
		const mul = sort.dir === "asc" ? 1 : -1;

		const get = (u) => {
			switch (sort.key) {
				case "email":
					return (u.email || "").toLowerCase();
				case "roles":
					return (u.roles || []).length;
				case "emailConfirmed":
					return u.emailConfirmed ? 1 : 0;
				default:
					return (u.email || "").toLowerCase();
			}
		};

		arr.sort((a, b) => {
			const av = get(a);
			const bv = get(b);
			if (av < bv) return -1 * mul;
			if (av > bv) return 1 * mul;
			return 0;
		});
		return arr;
	}, [filtered, sort]);

	const summary = useMemo(() => {
		const total = users.length;
		let admins = 0;
		let verified = 0;

		for (const u of users) {
			if ((u.roles || []).includes(ADMIN_ROLE)) admins++;
			if (u.emailConfirmed) verified++;
		}

		return {
			total,
			admins,
			nonAdmins: total - admins,
			verified,
			unverified: total - verified,
		};
	}, [users]);

	// Returns true on success, false on error
	async function callAndUpdate(url, options, updater) {
		setActionError(null);
		try {
			const res = await fetch(url, {
				...options,
				headers: { ...headers, ...(options?.headers || {}) },
				credentials: "include",
			});
			if (!res.ok) throw new Error(`${res.status}`);
			if (typeof updater === "function") {
				setUsers((prev) => prev.map(updater));
			}
			return true;
		} catch (e) {
			console.error(e);
			setActionError(e?.message || String(e));
			return false;
		}
	}

	function openRolePicker(user) {
		setRolePickerUser(user);
	}

	function closeRolePicker() {
		setRolePickerUser(null);
		setRoleSearch("");
	}

	// Toggle a role: if user has it -> remove, otherwise -> add.
	// Also prevents user from removing their own Admin role.
	async function toggleRole(user, role) {
		const hasRole = (user.roles || []).includes(role);

		if (hasRole && role === ADMIN_ROLE && currentUserId && user.id === currentUserId) {
			alert("You cannot remove your own Admin role.");
			return;
		}

		const method = hasRole ? "DELETE" : "POST";

		await callAndUpdate(`/api/admin/users/${user.id}/roles/${encodeURIComponent(role)}`, { method }, (u) => {
			if (u.id !== user.id) return u;
			if (hasRole) {
				return {
					...u,
					roles: (u.roles || []).filter((r) => r !== role),
				};
			}
			return {
				...u,
				roles: Array.from(new Set([...(u.roles || []), role])),
			};
		});
	}

	function verifyEmail(user) {
		if (user.emailConfirmed) return;
		if (!window.confirm(`Mark ${user.email} as email verified?`)) return;

		callAndUpdate(`/api/admin/users/${user.id}/verify-email`, { method: "POST" }, (u) => (u.id === user.id ? { ...u, emailConfirmed: true } : u));
	}

	function resendEmail(user) {
		callAndUpdate(`/api/admin/users/${user.id}/resend-confirmation`, {
			method: "POST",
		});
	}

	// Keep rolePickerUser in sync if users list changes
	useEffect(() => {
		if (!rolePickerUser) return;
		const updated = users.find((u) => u.id === rolePickerUser.id);
		if (updated) setRolePickerUser(updated);
	}, [users, rolePickerUser]);

	return (
		<section style={styles.container}>
			<header style={styles.headerRow}>
				<h1 style={{ margin: 0 }}>Users - Admin</h1>
			</header>

			{loading && <p>Loading users…</p>}
			{pageError && <p style={{ color: "#ef4444" }}>Error: {pageError}</p>}

			{!loading && !pageError && (
				<>
					<div style={styles.layout}>
						<div style={styles.leftCol}>
							{/* Summary cards */}
							<div style={styles.summaryRow}>
								<div style={styles.summaryCard}>
									<div style={styles.summaryLabel}>Total users</div>
									<div style={styles.summaryValue}>{summary.total}</div>
								</div>
								<div style={styles.summaryCard}>
									<div style={styles.summaryLabel}>Admins</div>
									<div style={styles.summaryValue}>{summary.admins}</div>
								</div>
								<div style={styles.summaryCard}>
									<div style={styles.summaryLabel}>Verified</div>
									<div style={styles.summaryValue}>
										{summary.verified} / {summary.total}
									</div>
								</div>
							</div>

							{/* Filters */}
							<div style={styles.controlsRow}>
								<input placeholder="Search email or role…" style={styles.search} value={search} onChange={(e) => setSearch(e.target.value)} />

								<select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} style={styles.select}>
									<option value="all">All users</option>
									<option value="admins">Admins only</option>
									<option value="non-admins">Non-admins</option>
								</select>

								<select value={emailFilter} onChange={(e) => setEmailFilter(e.target.value)} style={styles.select}>
									<option value="all">All emails</option>
									<option value="verified">Only verified</option>
									<option value="unverified">Only unverified</option>
								</select>

								<button style={styles.refreshInlineBtn} onClick={loadAll}>
									Refresh
								</button>
							</div>

							{/* Table */}
							<div style={styles.card}>
								<div style={styles.tableHeader}>
									<h3 style={styles.cardTitle}>Users ({sorted.length})</h3>
								</div>

								<div style={styles.tableWrapper}>
									<table style={styles.table}>
										<thead style={styles.thead}>
											<tr>
												<th style={styles.th}>
													<button style={styles.thBtn} onClick={() => toggleSort("email")}>
														Email {arrow("email")}
													</button>
												</th>
												<th style={styles.th}>
													<button style={styles.thBtn} onClick={() => toggleSort("roles")}>
														Roles {arrow("roles")}
													</button>
												</th>
												<th style={styles.th}>
													<button style={styles.thBtn} onClick={() => toggleSort("emailConfirmed")}>
														Email status {arrow("emailConfirmed")}
													</button>
												</th>
												<th style={styles.thRight}>Actions</th>
											</tr>
										</thead>
										<tbody>
											{sorted.map((u, i) => (
												<tr key={u.id} style={i % 2 ? styles.trOdd : undefined}>
													<td style={styles.td}>{u.email}</td>
													<td style={styles.td}>
														{(u.roles || []).length > 0 ? (
															<div style={styles.rolePillRow}>
																{(u.roles || []).slice(0, 3).map((role) => (
																	<span key={role} style={styles.rolePillLabel}>
																		{role}
																	</span>
																))}

																{(u.roles || []).length > 3 && (
																	<button type="button" onClick={() => openRolePicker(u)} style={styles.moreRolesBtn}>
																		+{(u.roles || []).length - 3} more
																	</button>
																)}
															</div>
														) : (
															<span style={{ color: "#9ca3af" }}>(none)</span>
														)}
													</td>
													<td style={styles.td}>{u.emailConfirmed ? <span style={styles.verifiedBadge}>Verified</span> : <span style={styles.unverifiedBadge}>Unverified</span>}</td>
													<td style={styles.tdRight}>
														<button onClick={() => openRolePicker(u)} style={styles.addAnyRoleBtn}>
															Manage roles
														</button>
														{!u.emailConfirmed && (
															<>
																<button onClick={() => verifyEmail(u)} style={styles.verifyBtn}>
																	Verify
																</button>
																<button onClick={() => resendEmail(u)} style={styles.resendBtn}>
																	Resend email
																</button>
															</>
														)}
													</td>
												</tr>
											))}

											{sorted.length === 0 && (
												<tr>
													<td colSpan={4} style={{ textAlign: "center", padding: 20 }}>
														No users match your filters.
													</td>
												</tr>
											)}
										</tbody>
									</table>
								</div>

								{actionError && (
									<div style={styles.alert} role="alert">
										<span style={{ flex: 1 }}>Action error: {actionError}</span>
										<button type="button" onClick={() => setActionError(null)} style={styles.alertClose}>
											×
										</button>
									</div>
								)}
							</div>
						</div>

						<aside style={styles.rightCol} />
					</div>

					{/* Role picker modal */}
					{rolePickerUser && (
						<div style={styles.modalBackdrop}>
							<div style={styles.modal}>
								<div style={styles.modalHeader}>
									<h3 style={styles.modalTitle}>Add role</h3>
									<button type="button" onClick={closeRolePicker} style={styles.modalClose} aria-label="Close">
										×
									</button>
								</div>
								<p style={styles.modalSubTitle}>
									Choose a role to assign to <strong>{rolePickerUser.email}</strong>.
								</p>

								<div style={styles.modalRolesList}>
									<input type="text" placeholder="Search roles…" value={roleSearch} onChange={(e) => setRoleSearch(e.target.value)} style={styles.roleSearchInput} />

									{availableRoles.length === 0 && !roleSearch.trim() && <p style={{ color: "#6b7280", fontSize: 14 }}>No roles are configured yet.</p>}

									{availableRoles
										.filter((role) => role.toLowerCase().includes(roleSearch.trim().toLowerCase()))
										.map((role) => {
											const alreadyHas = (rolePickerUser.roles || []).includes(role);
											return (
												<button
													key={role}
													type="button"
													onClick={() => toggleRole(rolePickerUser, role)}
													style={{
														...styles.roleChoiceBtn,
														...(alreadyHas ? styles.roleChoiceBtnActive : null),
													}}>
													<span>{role}</span>
													{alreadyHas && <span style={styles.roleChoiceTag}>click to remove</span>}
												</button>
											);
										})}
									{availableRoles.length > 0 && availableRoles.filter((r) => r.toLowerCase().includes(roleSearch.trim().toLowerCase())).length === 0 && <p style={{ color: "#6b7280", fontSize: 14 }}>No roles match your search.</p>}
								</div>
							</div>
						</div>
					)}
				</>
			)}
		</section>
	);
};

const styles = {
	container: {
		maxWidth: 1200,
		margin: "0 auto",
		padding: 20,
		fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
	},
	headerRow: {
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
		marginBottom: 20,
		maxWidth: 900,
		marginInline: "auto",
		paddingInline: 4,
		boxSizing: "border-box",
	},
	layout: {
		display: "flex",
		justifyContent: "center",
		alignItems: "flex-start",
	},
	leftCol: {
		display: "flex",
		flexDirection: "column",
		gap: 16,
		width: "100%",
		maxWidth: 900,
		margin: "0 auto",
	},
	rightCol: {
		display: "none",
	},
	summaryRow: {
		display: "grid",
		gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
		gap: 12,
	},
	summaryCard: {
		borderRadius: 12,
		border: "1px solid #e5e7eb",
		background: "#fff",
		padding: 12,
	},
	summaryLabel: { fontSize: 12, color: "#6b7280" },
	summaryValue: { fontSize: 20, fontWeight: 600 },

	controlsRow: {
		display: "flex",
		gap: 8,
		alignItems: "center",
		flexWrap: "wrap",
	},
	search: {
		padding: "8px 10px",
		borderRadius: 8,
		border: "1px solid #e5e7eb",
		minWidth: 260,
		flex: "1 1 320px",
		boxSizing: "border-box",
	},
	select: {
		padding: "8px 10px",
		borderRadius: 8,
		border: "1px solid #e5e7eb",
		boxSizing: "border-box",
	},
	refreshInlineBtn: {
		padding: "8px 12px",
		border: "1px solid #e5e7eb",
		borderRadius: 8,
		background: "#fff",
		cursor: "pointer",
		marginLeft: "auto",
		height: 38,
	},

	card: {
		background: "#fff",
		border: "1px solid #e5e7eb",
		borderRadius: 12,
		padding: 16,
	},
	cardTitle: { margin: 0, marginBottom: 8 },
	tableHeader: {
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
		marginBottom: 8,
	},

	tableWrapper: {
		overflowX: "auto",
		border: "1px solid #e5e7eb",
		borderRadius: 12,
	},
	table: {
		width: "100%",
		borderCollapse: "separate",
		borderSpacing: 0,
		fontSize: 14,
		minWidth: 700,
	},
	thead: {
		position: "sticky",
		top: 0,
		background: "#f8fafc",
		zIndex: 1,
	},
	th: {
		textAlign: "left",
		padding: "10px 12px",
		fontWeight: 600,
		borderBottom: "1px solid #e5e7eb",
		whiteSpace: "nowrap",
	},
	thRight: {
		textAlign: "right",
		padding: "10px 12px",
		fontWeight: 600,
		borderBottom: "1px solid #e5e7eb",
		whiteSpace: "nowrap",
	},
	td: {
		padding: "10px 12px",
		borderBottom: "1px solid #f1f5f9",
		verticalAlign: "middle",
	},
	tdRight: {
		padding: "10px 12px",
		borderBottom: "1px solid #f1f5f9",
		textAlign: "right",
		verticalAlign: "middle",
		whiteSpace: "nowrap",
	},
	trOdd: { background: "#fcfdff" },

	rolePillRow: {
		display: "flex",
		flexWrap: "wrap",
		gap: 6,
	},
	rolePillLabel: {
		display: "inline-flex",
		alignItems: "center",
		padding: "2px 10px",
		borderRadius: 9999,
		border: "1px solid #e5e7eb",
		background: "#f9fafb",
		fontSize: 12,
		color: "#374151",
	},
	moreRolesBtn: {
		border: "none",
		background: "transparent",
		color: "#4b5563",
		fontSize: 12,
		cursor: "pointer",
		padding: 0,
		textDecoration: "underline",
	},
	verifiedBadge: {
		display: "inline-block",
		padding: "4px 8px",
		background: "#ecfdf5",
		color: "#065f46",
		borderRadius: 9999,
	},
	unverifiedBadge: {
		display: "inline-block",
		padding: "4px 8px",
		background: "#fffbeb",
		color: "#92400e",
		borderRadius: 9999,
	},

	addAnyRoleBtn: {
		marginRight: 8,
		padding: "6px 10px",
		borderRadius: 8,
		border: "1px solid #e5e7eb",
		background: "#ffffff",
		color: "#374151",
		cursor: "pointer",
		fontWeight: 500,
	},
	verifyBtn: {
		marginRight: 8,
		padding: "6px 10px",
		borderRadius: 8,
		border: "1px solid #dbeafe",
		background: "#eff6ff",
		color: "#2563eb",
		cursor: "pointer",
		fontWeight: 500,
	},
	resendBtn: {
		padding: "6px 10px",
		borderRadius: 8,
		border: "1px solid #e5e7eb",
		background: "#fff",
		color: "#374151",
		cursor: "pointer",
	},

	thBtn: {
		background: "transparent",
		border: "none",
		padding: 0,
		cursor: "pointer",
		font: "inherit",
	},

	alert: {
		display: "flex",
		alignItems: "center",
		gap: 8,
		marginTop: 8,
		padding: "10px 12px",
		border: "1px solid #fecaca",
		background: "#fef2f2",
		color: "#b91c1c",
		borderRadius: 8,
	},
	alertClose: {
		border: "none",
		background: "transparent",
		cursor: "pointer",
		fontSize: 18,
		lineHeight: 1,
		padding: 0,
		color: "#b91c1c",
	},
	modalBackdrop: {
		position: "fixed",
		inset: 0,
		background: "rgba(15,23,42,0.35)",
		display: "flex",
		alignItems: "center",
		justifyContent: "center",
		zIndex: 50,
	},
	modal: {
		width: "100%",
		maxWidth: 420,
		background: "#ffffff",
		borderRadius: 16,
		border: "1px solid #e5e7eb",
		boxShadow: "0 20px 50px rgba(15,23,42,0.25)",
		padding: 16,
		boxSizing: "border-box",
	},
	modalHeader: {
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
		marginBottom: 4,
	},
	modalTitle: {
		margin: 0,
		fontSize: 18,
		fontWeight: 600,
		color: "#111827",
	},
	modalClose: {
		border: "none",
		background: "transparent",
		cursor: "pointer",
		fontSize: 20,
		lineHeight: 1,
		padding: 0,
		color: "#6b7280",
	},
	modalSubTitle: {
		margin: "4px 0 10px",
		fontSize: 14,
		color: "#4b5563",
	},
	modalRolesList: {
		display: "flex",
		flexDirection: "column",
		gap: 8,
		marginTop: 4,
	},
	roleChoiceBtn: {
		width: "100%",
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
		padding: "8px 10px",
		borderRadius: 10,
		border: "1px solid #e5e7eb",
		background: "#f9fafb",
		cursor: "pointer",
		fontSize: 14,
	},
	roleChoiceBtnActive: {
		borderColor: "#6366f1",
		background: "#eef2ff",
	},
	roleChoiceTag: {
		fontSize: 11,
		color: "#6b7280",
	},
	roleSearchInput: {
		padding: "8px 10px",
		borderRadius: 8,
		border: "1px solid #e5e7eb",
		marginBottom: 6,
		fontSize: 14,
		boxSizing: "border-box",
	},
};

export default AdminUsers;
