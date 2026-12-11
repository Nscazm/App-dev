"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./styles/profile.module.css";

export default function Profile() {
	const router = useRouter();

	const [loggingOut, setLoggingOut] = useState(false);
	const [logoutError, setLogoutError] = useState("");
	const [user, setUser] = useState(null);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");

	const [formData, setFormData] = useState({
		first_name: "",
		last_name: "",
		email: "",
	});

	const [passwordData, setPasswordData] = useState({
		current_password: "",
		new_password: "",
		confirm_password: "",
	});

	const [passwordSaving, setPasswordSaving] = useState(false);
	const [passwordError, setPasswordError] = useState("");
	const [passwordSuccess, setPasswordSuccess] = useState("");

	useEffect(() => {
		let ignore = false;

		async function fetchProfile() {
			try {
				const response = await fetch("/api/profile", {
					credentials: "include",
				});

				const data = await response.json();

				if (!response.ok || !data.success) {
					throw new Error(
						data.message || "Failed to load profile.",
					);
				}

				if (!ignore) {
					setUser(data.user);
					setFormData({
						first_name: data.user.first_name,
						last_name: data.user.last_name,
						email: data.user.email,
					});
				}
			} catch (err) {
				if (!ignore) {
					setError(err.message);
				}
			} finally {
				if (!ignore) {
					setLoading(false);
				}
			}
		}

		fetchProfile();

		return () => {
			ignore = true;
		};
	}, []);

	function handleChange(e) {
		const { name, value } = e.target;

		setFormData((previous) => ({
			...previous,
			[name]: value,
		}));
	}

	async function handleSubmit(e) {
		e.preventDefault();

		setError("");
		setSuccess("");
		setSaving(true);

		try {
			const response = await fetch("/api/profile", {
				method: "PUT",
				credentials: "include",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify(formData),
			});

			const data = await response.json();

			if (!response.ok || !data.success) {
				throw new Error(
					data.message || "Failed to update profile.",
				);
			}

			setUser(data.user);

			setFormData({
				first_name: data.user.first_name,
				last_name: data.user.last_name,
				email: data.user.email,
			});

			setSuccess("Profile updated successfully.");
		} catch (err) {
			setError(err.message);
		} finally {
			setSaving(false);
		}
	}

	function handlePasswordChange(e) {
		const { name, value } = e.target;

		setPasswordData((previous) => ({
			...previous,
			[name]: value,
		}));
	}

	async function handlePasswordSubmit(e) {
		e.preventDefault();

		setPasswordError("");
		setPasswordSuccess("");
		setPasswordSaving(true);

		try {
			const response = await fetch("/api/profile/change-password", {
				method: "PUT",
				credentials: "include",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify(passwordData),
			});

			const data = await response.json();

			if (!response.ok || !data.success) {
				throw new Error(
					data.message || "Failed to change password.",
				);
			}

			setPasswordData({
				current_password: "",
				new_password: "",
				confirm_password: "",
			});

			setPasswordSuccess(data.message);
		} catch (err) {
			setPasswordError(err.message);
		} finally {
			setPasswordSaving(false);
		}
	}

	async function handleLogout() {
		setLoggingOut(true);
		setLogoutError("");

		try {
			const response = await fetch("/api/auth/logout", {
				method: "POST",
				credentials: "include",
			});

			const data = await response.json();

			if (!response.ok || !data.success) {
				throw new Error(data.message || "Failed to log out.");
			}

			router.replace("/login");
			router.refresh();
		} catch (err) {
			setLogoutError(err.message);
			setLoggingOut(false);
		}
	}
	if (loading) {
		return <div className={styles.loading}>Loading profile...</div>;
	}

	if (!user) {
		return (
			<div className={styles.container}>
				<div className={styles.error}>
					{error || "Unable to load your profile."}
				</div>
			</div>
		);
	}

	return (
		<main className={styles.container}>
			<header className={styles.header}>
				<h1>My Profile</h1>
				<p>Manage your personal account information.</p>
			</header>

			<section className={styles.profileCard}>
				<div className={styles.divider}></div>

				<form onSubmit={handlePasswordSubmit}>
					<h3>Change Password</h3>

					{passwordError && (
						<div className={styles.error}>
							{passwordError}
						</div>
					)}

					{passwordSuccess && (
						<div className={styles.success}>
							{passwordSuccess}
						</div>
					)}

					<div className={styles.passwordForm}>
						<div className={styles.formGroup}>
							<label htmlFor="current_password">
								Current Password
							</label>

							<input
								id="current_password"
								name="current_password"
								type="password"
								value={
									passwordData.current_password
								}
								onChange={handlePasswordChange}
								required
							/>
						</div>

						<div className={styles.formGroup}>
							<label htmlFor="new_password">
								New Password
							</label>

							<input
								id="new_password"
								name="new_password"
								type="password"
								value={
									passwordData.new_password
								}
								onChange={handlePasswordChange}
								minLength={8}
								required
							/>
						</div>

						<div className={styles.formGroup}>
							<label htmlFor="confirm_password">
								Confirm New Password
							</label>

							<input
								id="confirm_password"
								name="confirm_password"
								type="password"
								value={
									passwordData.confirm_password
								}
								onChange={handlePasswordChange}
								minLength={8}
								required
							/>
						</div>
					</div>

					<div className={styles.actions}>
						<button
							type="submit"
							disabled={passwordSaving}
						>
							{passwordSaving
								? "Updating..."
								: "Change Password"}
						</button>
					</div>
				</form>

				<div className={styles.profileHeader}>
					<div className={styles.avatar}>
						{user.first_name.charAt(0).toUpperCase()}
					</div>

					<div>
						<h2>
							{user.first_name} {user.last_name}
						</h2>
						<p className={styles.role}>{user.role}</p>
					</div>
				</div>

				<div className={styles.divider}></div>

				<form onSubmit={handleSubmit}>
					<h3>Personal Information</h3>

					{error && (
						<div className={styles.error}>{error}</div>
					)}

					{success && (
						<div className={styles.success}>
							{success}
						</div>
					)}

					<div className={styles.formGrid}>
						<div className={styles.formGroup}>
							<label htmlFor="first_name">
								First Name
							</label>

							<input
								id="first_name"
								name="first_name"
								type="text"
								value={formData.first_name}
								onChange={handleChange}
								required
							/>
						</div>

						<div className={styles.formGroup}>
							<label htmlFor="last_name">
								Last Name
							</label>

							<input
								id="last_name"
								name="last_name"
								type="text"
								value={formData.last_name}
								onChange={handleChange}
								required
							/>
						</div>

						<div className={styles.formGroup}>
							<label htmlFor="email">
								Email Address
							</label>

							<input
								id="email"
								name="email"
								type="email"
								value={formData.email}
								onChange={handleChange}
								required
							/>
						</div>

						<div className={styles.formGroup}>
							<label>Account Role</label>

							<input
								type="text"
								value={user.role}
								disabled
							/>
						</div>
					</div>

					<div className={styles.accountInfo}>
						<p>
							<strong>Account Created:</strong>{" "}
							{new Date(
								user.created_at,
							).toLocaleDateString()}
						</p>
					</div>

					<div className={styles.actions}>
						<button type="submit" disabled={saving}>
							{saving
								? "Saving..."
								: "Save Changes"}
						</button>
					</div>
				</form>

				<div className={styles.divider}></div>

				<div className={styles.logoutSection}>
					<div>
						<h3>Logout</h3>
						<p>Sign out of your RollCall account.</p>
					</div>

					{logoutError && (
						<div className={styles.error}>
							{logoutError}
						</div>
					)}

					<button
						type="button"
						className={styles.logoutButton}
						onClick={handleLogout}
						disabled={loggingOut}
					>
						{loggingOut ? "Logging out..." : "Log Out"}
					</button>
				</div>
			</section>
		</main>
	);
}
