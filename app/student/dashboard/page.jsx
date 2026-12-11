"use client";

import { useEffect, useState } from "react";
import styles from "./dashboard.module.css";

export default function StudentDashboard() {
	const [dashboard, setDashboard] = useState(null);
	const [recentAttendance, setRecentAttendance] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	useEffect(() => {
		let ignore = false;

		async function fetchDashboard() {
			try {
				const response = await fetch("/api/student/dashboard", {
					credentials: "include",
				});

				const data = await response.json();

				if (!response.ok || !data.success) {
					throw new Error(
						data.message || "Failed to load dashboard.",
					);
				}

				if (!ignore) {
					setDashboard(data.dashboard);
					setRecentAttendance(data.recent_attendance || []);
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

		fetchDashboard();

		return () => {
			ignore = true;
		};
	}, []);

	if (loading) {
		return <div className={styles.loading}>Loading dashboard...</div>;
	}

	if (error) {
		return <div className={styles.error}>{error}</div>;
	}

	const statistics = [
		{
			label: "Total Classes",
			value: dashboard.total_classes,
		},
		{
			label: "Attendance Records",
			value: dashboard.total_records,
		},
		{
			label: "Overall Attendance",
			value:
				dashboard.attendance_percentage !== null
					? `${dashboard.attendance_percentage.toFixed(2)}%`
					: "N/A",
		},
		{
			label: "Present",
			value: dashboard.present,
		},
		{
			label: "Absent",
			value: dashboard.absent,
		},
		{
			label: "Late",
			value: dashboard.late,
		},
		{
			label: "Excused",
			value: dashboard.excused,
		},
	];

	return (
		<main className={styles.container}>
			<section className={styles.header}>
				<div>
					<h1>Student Dashboard</h1>
					<p>
						Monitor your classes and attendance
						progress.
					</p>
				</div>
			</section>

			<section className={styles.statistics}>
				{statistics.map((item) => (
					<div className={styles.card} key={item.label}>
						<p>{item.label}</p>
						<h2>{item.value}</h2>
					</div>
				))}
			</section>

			<section className={styles.recentSection}>
				<div className={styles.sectionHeader}>
					<h2>Recent Attendance</h2>
					<p>Your latest attendance records.</p>
				</div>

				{recentAttendance.length === 0 ? (
					<div className={styles.empty}>
						No attendance records available yet.
					</div>
				) : (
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
								{recentAttendance.map(
									(record) => (
										<tr key={record.id}>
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
									),
								)}
							</tbody>
						</table>
					</div>
				)}
			</section>
		</main>
	);
}
