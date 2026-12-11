"use client";

import { useEffect, useState } from "react";
import styles from "./calendar.module.css";

export default function StudentCalendar() {
	const today = new Date();

	const [month, setMonth] = useState(today.getMonth() + 1);
	const [year, setYear] = useState(today.getFullYear());
	const [records, setRecords] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	useEffect(() => {
		let ignore = false;

		async function fetchAttendance() {
			try {
				setLoading(true);
				setError("");

				const response = await fetch(
					`/api/student/attendance-calendar?month=${month}&year=${year}`,
					{ credentials: "include" },
				);

				const data = await response.json();

				if (!response.ok || !data.success) {
					throw new Error(
						data.message ||
							"Failed to load attendance.",
					);
				}

				if (!ignore) {
					setRecords(data.records || []);
				}
			} catch (err) {
				if (!ignore) {
					setError(err.message);
					setRecords([]);
				}
			} finally {
				if (!ignore) setLoading(false);
			}
		}

		fetchAttendance();

		return () => {
			ignore = true;
		};
	}, [month, year]);

	const firstDay = new Date(year, month - 1, 1).getDay();
	const daysInMonth = new Date(year, month, 0).getDate();

	const calendarDays = [
		...Array(firstDay).fill(null),
		...Array.from({ length: daysInMonth }, (_, i) => i + 1),
	];

	const recordsByDate = records.reduce((acc, record) => {
		const date = new Date(record.attendance_date);
		const day = date.getDate();

		if (!acc[day]) acc[day] = [];
		acc[day].push(record);

		return acc;
	}, {});

	const monthName = new Date(year, month - 1).toLocaleString("en-US", {
		month: "long",
	});

	function changeMonth(direction) {
		const newDate = new Date(year, month - 1 + direction, 1);

		setMonth(newDate.getMonth() + 1);
		setYear(newDate.getFullYear());
	}

	return (
		<main className={styles.container}>
			<div className={styles.header}>
				<div>
					<h1>Attendance Calendar</h1>
					<p>View your attendance records by date.</p>
				</div>

				<div className={styles.navigation}>
					<button onClick={() => changeMonth(-1)}>←</button>

					<h2>
						{monthName} {year}
					</h2>

					<button onClick={() => changeMonth(1)}>→</button>
				</div>
			</div>

			<div className={styles.legend}>
				<span className={styles.present}>Present</span>
				<span className={styles.absent}>Absent</span>
				<span className={styles.late}>Late</span>
				<span className={styles.excused}>Excused</span>
			</div>

			{error && <p className={styles.error}>{error}</p>}

			<section className={styles.calendar}>
				{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
					(day) => (
						<div className={styles.weekday} key={day}>
							{day}
						</div>
					),
				)}

				{calendarDays.map((day, index) => (
					<div className={styles.day} key={index}>
						{day && (
							<>
								<span
									className={
										styles.dayNumber
									}
								>
									{day}
								</span>

								{recordsByDate[day]?.map(
									(record) => (
										<div
											key={
												record.id
											}
											className={`${styles.record} ${
												styles[
													record.status.toLowerCase()
												]
											}`}
											title={`${record.class_name}: ${record.status}`}
										>
											{
												record.class_name
											}{" "}
											-{" "}
											{
												record.status
											}
										</div>
									),
								)}
							</>
						)}
					</div>
				))}
			</section>

			{loading && (
				<p className={styles.loading}>
					Loading attendance calendar...
				</p>
			)}

			{!loading && !error && records.length === 0 && (
				<p className={styles.empty}>
					No attendance records for this month.
				</p>
			)}
		</main>
	);
}
