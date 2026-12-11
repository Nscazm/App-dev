"use client";

import styles from "./login.module.css";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Login() {
	const router = useRouter();

	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);

	async function handleLogin(event) {
		event.preventDefault();

		setError("");
		setLoading(true);

		try {
			const response = await fetch("/api/auth/login", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				credentials: "include",
				body: JSON.stringify({
					email,
					password,
				}),
			});

			const data = await response.json();

			if (!response.ok) {
				setError(data.message || "Login failed.");
				return;
			}

			// Redirect based on the user's role
			if (data.user.role === "teacher") {
				router.push("/teacher/dashboard");
			} else if (data.user.role === "student") {
				router.push("/student/dashboard");
			}
		} catch (error) {
			console.error("Login Error:", error);
			setError("Something went wrong. Please try again.");
		} finally {
			setLoading(false);
		}
	}

	return (
		<div className={styles.container}>
			<div className={styles.header}>
				<div>
					<h1>Hello,</h1>
					<h1>
						Roll<span>Call!</span>
					</h1>
					<p>
						Roll Call is a web-based Classroom
						Attendance Monitoring System designed to
						modernize the traditional paper-based
						attendance checking process. It provides
						teachers with a centralized platform to
						manage their classes, organize student
						records, and monitor daily classroom
						attendance efficiently.
					</p>
				</div>
			</div>

			<div className={styles.form}>
				<div className={styles.formHeading}>
					<h1>RollCall</h1>

					<h2>Welcome Back!</h2>
					<p>
						Welcome Back! Please enter your details to
						login
					</p>
				</div>

				<form onSubmit={handleLogin}>
					<input
						type="email"
						placeholder="Email"
						value={email}
						onChange={(event) =>
							setEmail(event.target.value)
						}
						required
					/>

					<input
						type="password"
						placeholder="Password"
						value={password}
						onChange={(event) =>
							setPassword(event.target.value)
						}
						required
					/>

					{error && <p role="alert">{error}</p>}

					<button type="submit" disabled={loading}>
						{loading ? "Logging in..." : "Log In"}
					</button>

					<p>
						Don`t have an account?{" "}
						<Link href="/signup">Sign Up Here!</Link>
					</p>
				</form>
			</div>
		</div>
	);
}
