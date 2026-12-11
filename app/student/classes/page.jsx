"use client";

import { useEffect, useState } from "react";
import styles from "./classes.module.css";
import { useRouter } from "next/navigation";

export default function StudentClasses() {
	const router = useRouter();

	const [classes, setClasses] = useState([]);
	const [loading, setLoading] = useState(true);
	const [enrollingId, setEnrollingId] = useState(null);
	const [error, setError] = useState("");
	const [message, setMessage] = useState("");

	useEffect(() => {
		let ignore = false;

		async function fetchClasses() {
			try {
				const response = await fetch("/api/student/classes", {
					credentials: "include",
				});

				const data = await response.json();

				if (!response.ok || !data.success) {
					throw new Error(
						data.message || "Failed to load classes.",
					);
				}

				if (!ignore) {
					setClasses(data.classes || []);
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

		fetchClasses();

		return () => {
			ignore = true;
		};
	}, []);

	async function handleEnroll(classId) {
		setEnrollingId(classId);
		setError("");
		setMessage("");

		try {
			const response = await fetch("/api/student/classes", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				credentials: "include",
				body: JSON.stringify({
					class_id: classId,
				}),
			});

			const data = await response.json();

			if (!response.ok || !data.success) {
				throw new Error(
					data.message || "Failed to enroll in class.",
				);
			}

			setClasses((previousClasses) =>
				previousClasses.map((item) =>
					item.id === classId
						? { ...item, is_enrolled: true }
						: item,
				),
			);

			setMessage("Successfully enrolled in class.");
		} catch (err) {
			setError(err.message);
		} finally {
			setEnrollingId(null);
		}
	}

	if (loading) {
		return <div className={styles.loading}>Loading classes...</div>;
	}

	return (
		<main className={styles.container}>
			<header className={styles.header}>
				<div>
					<h1>My Classes</h1>
					<p>
						Browse available classes and enroll in your
						subjects.
					</p>
				</div>
			</header>

			{error && <div className={styles.error}>{error}</div>}
			{message && <div className={styles.success}>{message}</div>}

			{classes.length === 0 ? (
				<div className={styles.empty}>
					<h2>No classes available</h2>
					<p>There are currently no classes to display.</p>
				</div>
			) : (
				<section className={styles.grid}>
					{classes.map((item) => (
						<article
							className={styles.card}
							key={item.id}
						>
							<div className={styles.cardHeader}>
								<h2>{item.class_name}</h2>

								<span
									className={
										item.is_enrolled
											? styles.enrolled
											: styles.available
									}
								>
									{item.is_enrolled
										? "Enrolled"
										: "Available"}
								</span>
							</div>

							<p className={styles.description}>
								{item.description ||
									"No description provided."}
							</p>

							<div className={styles.teacher}>
								<span>Teacher</span>
								<strong>
									{item.teacher_name ||
										"Not specified"}
								</strong>
							</div>

							{item.is_enrolled ? (
								<button
									className={
										styles.enrollButton
									}
									onClick={() =>
										router.push(
											`/student/classes/${item.id}`,
										)
									}
								>
									View Details
								</button>
							) : (
								<button
									className={
										styles.enrollButton
									}
									disabled={
										enrollingId !== null
									}
									onClick={() =>
										handleEnroll(
											item.id,
										)
									}
								>
									{enrollingId === item.id
										? "Enrolling..."
										: "Enroll Now"}
								</button>
							)}
						</article>
					))}
				</section>
			)}
		</main>
	);
}
