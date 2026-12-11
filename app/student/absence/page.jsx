"use client";

import { useEffect, useState } from "react";
import styles from "./absence.module.css";

export default function StudentAbsence() {
	const [absences, setAbsences] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	useEffect(() => {
		let ignore = false;

		async function fetchAbsences() {
			try {
				const response = await fetch("/api/student/absence", {
					credentials: "include",
				});

				const data = await response.json();

				if (!response.ok || !data.success) {
					throw new Error(
						data.message ||
							"Failed to retrieve absence records.",
					);
				}

				if (!ignore) {
					setAbsences(data.absences || []);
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

		fetchAbsences();

		return () => {
			ignore = true;
		};
	}, []);

	if (loading) {
		return (
			<div className={styles.loading}>
				Loading absence records...
			</div>
		);
	}

	return (
		<main className={styles.container}>
			<header className={styles.header}>
				<div>
					<h1>My Absences</h1>
					<p>
						Review your recorded absences and attendance
						remarks.
					</p>
				</div>

				<div className={styles.totalCard}>
					<span>Total Absences</span>
					<strong>{absences.length}</strong>
				</div>
			</header>

			{error && <div className={styles.error}>{error}</div>}

			<section className={styles.content}>
				<div className={styles.sectionHeader}>
					<h2>Absence History</h2>
					<p>
						Your absence records, from newest to oldest.
					</p>
				</div>

				{absences.length === 0 && !error ? (
					<div className={styles.empty}>
						<h3>No Absences Recorded</h3>
						<p>
							You currently have no recorded
							absences.
						</p>
					</div>
				) : (
					!error && (
						<div className={styles.tableWrapper}>
							<table className={styles.table}>
								<thead>
									<tr>
										<th>Class</th>
										<th>Date</th>
										<th>Status</th>
										<th>Remarks</th>
									</tr>
								</thead>

								<tbody>
									{absences.map(
										(record) => (
											<tr
												key={
													record.id
												}
											>
												<td>
													{
														record.class_name
													}
												</td>
												<td>
													{new Date(
														`${record.attendance_date}T00:00:00`,
													).toLocaleDateString()}
												</td>
												<td>
													<span
														className={
															styles.absent
														}
													>
														{
															record.status
														}
													</span>
												</td>
												<td>
													{record.remarks ||
														"No remarks provided."}
												</td>
											</tr>
										),
									)}
								</tbody>
							</table>
						</div>
					)
				)}
			</section>
		</main>
	);
}
