"use client";

import styles from "./signup.module.css";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Signup() {
	const router = useRouter();

	const [formData, setFormData] = useState({
		first_name: "",
		last_name: "",
		email: "",
		password: "",
		confirmPassword: "",
		role: "student",
	});

	const [message, setMessage] = useState("");
	const [loading, setLoading] = useState(false);

	function handleChange(e) {
		const { name, value } = e.target;

		setFormData((prev) => ({
			...prev,
			[name]: value,
		}));
	}

	async function handleSubmit(e) {
		e.preventDefault();
		setMessage("");

		if (formData.password !== formData.confirmPassword) {
			setMessage("Passwords do not match.");
			return;
		}

		if (formData.password.length < 8) {
			setMessage("Password must be at least 8 characters.");
			return;
		}

		setLoading(true);

		try {
			const response = await fetch("/api/auth/register", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					first_name: formData.first_name.trim(),
					last_name: formData.last_name.trim(),
					email: formData.email.trim(),
					password: formData.password,
					role: formData.role,
				}),
			});

			const data = await response.json();

			if (!response.ok) {
				setMessage(data.message || "Registration failed.");
				return;
			}

			router.push("/login");
		} catch (error) {
			console.error("Registration Error:", error);
			setMessage("Something went wrong. Please try again.");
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

					<h2>Welcome!</h2>

					<p>
						Hello! Want to make an account? Please enter
						your details below.
					</p>
				</div>

				<form onSubmit={handleSubmit}>
					<div className={styles.name}>
						<input
							type="text"
							name="first_name"
							placeholder="First Name"
							value={formData.first_name}
							onChange={handleChange}
							required
						/>

						<input
							type="text"
							name="last_name"
							placeholder="Last Name"
							value={formData.last_name}
							onChange={handleChange}
							required
						/>
					</div>

					<input
						type="email"
						name="email"
						placeholder="Email"
						value={formData.email}
						onChange={handleChange}
						required
					/>

					<select
						name="role"
						value={formData.role}
						onChange={handleChange}
						required
					>
						<option value="student">Student</option>
						<option value="teacher">Teacher</option>
					</select>

					<input
						type="password"
						name="password"
						placeholder="Password"
						value={formData.password}
						onChange={handleChange}
						minLength={8}
						required
					/>

					<input
						type="password"
						name="confirmPassword"
						placeholder="Confirm Password"
						value={formData.confirmPassword}
						onChange={handleChange}
						minLength={8}
						required
					/>

					{message && <p role="alert">{message}</p>}

					<button type="submit" disabled={loading}>
						{loading
							? "Creating Account..."
							: "Sign Up"}
					</button>

					<p>
						Already have an account?{" "}
						<Link href="/login">Log In Here!</Link>
					</p>
				</form>
			</div>
		</div>
	);
}
