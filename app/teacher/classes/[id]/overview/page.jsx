"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import styles from "./overview.module.css";

export default function TeacherClassOverview() {
	const params = useParams();
	const router = useRouter();

	const [classData, setClassData] = useState(null);
	const [statistics, setStatistics] = useState(null);
	const [recentRecords, setRecentRecords] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	useEffect(() => {
		let ignore = false;

		async function fetchOverview() {
			try {
				const response = await fetch(
					`/api/teacher/classes/${params.id}/overview`,
					{ credentials: "include" },
				);

				const data = await response.json();

				if (!response.ok || !data.success) {
					throw new Error(
						data.message ||
							"Failed to load class overview.",
					);
				}

				if (!ignore) {
					setClassData(data.class);
					setStatistics(data.statistics);
					setRecentRecords(data.recent_records || []);
				}
			} catch (err) {
				if (!ignore) setError(err.message);
			} finally {
				if (!ignore) setLoading(false);
			}
		}

		fetchOverview();

		return () => {
			ignore = true;
		};
	}, [params.id]);

	if (loading) {
		return (
			<div className={styles.loading}>
				Loading class overview...
			</div>
		);
	}

	if (error) {
		return (
			<main className={styles.container}>
				<p className={styles.error}>{error}</p>
				<button onClick={() => router.push("/teacher/classes")}>
					Back to Classes
				</button>
			</main>
		);
	}

	if (!classData || !statistics) return null;

	const cards = [
		{ label: "Total Students", value: statistics.total_students },
		{ label: "Total Records", value: statistics.total_records },
		{ label: "Present", value: statistics.present },
		{ label: "Absent", value: statistics.absent },
		{ label: "Late", value: statistics.late },
		{ label: "Excused", value: statistics.excused },
		{
			label: "Attendance Rate",
			value:
				statistics.attendance_percentage !== null
					? `${statistics.attendance_percentage.toFixed(2)}%`
					: "N/A",
		},
	];

	return (
		<main className={styles.container}>
			<button
				className={styles.backButton}
				onClick={() => router.push("/teacher/classes")}
			>
				← Back to Classes
			</button>

			<section className={styles.header}>
				<h1>{classData.class_name}</h1>

				<p>
					{classData.description ||
						"No class description available."}
				</p>

				<small>
					Created:{" "}
					{new Date(
						classData.created_at,
					).toLocaleDateString()}
				</small>
			</section>

			<section className={styles.statisticsSection}>
				<h2>Class Statistics</h2>

				<div className={styles.grid}>
					{cards.map((card) => (
						<div
							className={styles.card}
							key={card.label}
						>
							<p>{card.label}</p>
							<h3>{card.value}</h3>
						</div>
					))}
				</div>
			</section>

			<section className={styles.recordsSection}>
				<h2>Recent Attendance Records</h2>

				{recentRecords.length === 0 ? (
					<p className={styles.empty}>
						No attendance records available yet.
					</p>
				) : (
					<div className={styles.tableWrapper}>
						<table className={styles.table}>
							<thead>
								<tr>
									<th>Student</th>
									<th>Date</th>
									<th>Status</th>
									<th>Remarks</th>
								</tr>
							</thead>

							<tbody>
								{recentRecords.map((record) => (
									<tr key={record.id}>
										<td>
											{
												record.first_name
											}{" "}
											{
												record.last_name
											}
										</td>

										<td>
											{new Date(
												record.attendance_date,
											).toLocaleDateString()}
										</td>

										<td>
											<span
												className={`${styles.status} ${
													styles[
														record.status.toLowerCase()
													]
												}`}
											>
												{
													record.status
												}
											</span>
										</td>

										<td>
											{record.remarks ||
												"—"}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</section>
		</main>
	);
}
