"use client";

import { useEffect, useState } from "react";
import styles from "./attendance-report.module.css";

export default function AttendanceReportPage() {
	const [classes, setClasses] = useState([]);
	const [selectedClass, setSelectedClass] = useState("");
	const [students, setStudents] = useState([]);
	const [classInfo, setClassInfo] = useState(null);

	const [loading, setLoading] = useState(true);
	const [reportLoading, setReportLoading] = useState(false);
	const [error, setError] = useState("");

	// Retrieve teacher's classes
	useEffect(() => {
		let ignore = false;

		async function fetchClasses() {
			try {
				const response = await fetch("/api/classes", {
					credentials: "include",
				});

				const data = await response.json();

				if (!response.ok) {
					throw new Error(
						data.message ||
							"Failed to retrieve classes.",
					);
				}

				if (!ignore) {
					setClasses(data.classes || []);

					if (data.classes?.length > 0) {
						setSelectedClass(
							String(data.classes[0].id),
						);
					}
				}
			} catch (error) {
				if (!ignore) {
					setError(error.message);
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

	// Retrieve attendance report
	useEffect(() => {
		if (!selectedClass) return;

		let ignore = false;

		async function fetchReport() {
			setReportLoading(true);
			setError("");

			try {
				const response = await fetch(
					`/api/teacher/attendance-report?class_id=${selectedClass}`,
					{
						credentials: "include",
					},
				);

				const data = await response.json();

				if (!response.ok) {
					throw new Error(
						data.message ||
							"Failed to retrieve attendance report.",
					);
				}

				if (!ignore) {
					setStudents(data.students || []);
					setClassInfo(data.class);
				}
			} catch (error) {
				if (!ignore) {
					setError(error.message);
					setStudents([]);
					setClassInfo(null);
				}
			} finally {
				if (!ignore) {
					setReportLoading(false);
				}
			}
		}

		fetchReport();

		return () => {
			ignore = true;
		};
	}, [selectedClass]);

	return (
		<div className={styles.container}>
			<div className={styles.header}>
				<div>
					<h1>Attendance Report</h1>
					<p>
						View attendance summaries for your students.
					</p>
				</div>
			</div>

			<div className={styles.filterCard}>
				<label htmlFor="classSelect">Select Class</label>

				<select
					id="classSelect"
					value={selectedClass}
					onChange={(e) => setSelectedClass(e.target.value)}
					disabled={loading || classes.length === 0}
				>
					<option value="">Select a class</option>

					{classes.map((classItem) => (
						<option
							key={classItem.id}
							value={classItem.id}
						>
							{classItem.class_name}
						</option>
					))}
				</select>
			</div>

			{loading && (
				<p className={styles.message}>Loading classes...</p>
			)}

			{error && <p className={styles.error}>{error}</p>}

			{!loading && classes.length === 0 && (
				<div className={styles.emptyState}>
					<h3>No Classes Found</h3>
					<p>
						Create a class first to view its attendance
						report.
					</p>
				</div>
			)}

			{reportLoading && (
				<p className={styles.message}>
					Loading attendance report...
				</p>
			)}

			{!reportLoading && classInfo && (
				<>
					<div className={styles.reportHeader}>
						<div>
							<h2>{classInfo.class_name}</h2>
							<p>
								{students.length} enrolled
								students
							</p>
						</div>
					</div>

					<div className={styles.tableContainer}>
						<table>
							<thead>
								<tr>
									<th>Student</th>
									<th>Email</th>
									<th>Total Records</th>
									<th>Present</th>
									<th>Absent</th>
									<th>Late</th>
									<th>Excused</th>
									<th>Attendance Rate</th>
								</tr>
							</thead>

							<tbody>
								{students.length > 0 ? (
									students.map(
										(student) => (
											<tr
												key={
													student.student_id
												}
											>
												<td>
													<strong>
														{
															student.first_name
														}{" "}
														{
															student.last_name
														}
													</strong>
												</td>
												<td>
													{
														student.email
													}
												</td>
												<td>
													{Number(
														student.total_records,
													)}
												</td>
												<td
													className={
														styles.present
													}
												>
													{Number(
														student.present_count,
													)}
												</td>
												<td
													className={
														styles.absent
													}
												>
													{Number(
														student.absent_count,
													)}
												</td>
												<td
													className={
														styles.late
													}
												>
													{Number(
														student.late_count,
													)}
												</td>
												<td
													className={
														styles.excused
													}
												>
													{Number(
														student.excused_count,
													)}
												</td>
												<td
													className={
														styles.percentage
													}
												>
													{student.attendance_percentage !==
													null
														? `${Number(student.attendance_percentage).toFixed(2)}%`
														: "N/A"}
												</td>
											</tr>
										),
									)
								) : (
									<tr>
										<td
											colSpan="8"
											className={
												styles.noData
											}
										>
											No enrolled
											students found
											in this class.
										</td>
									</tr>
								)}
							</tbody>
						</table>
					</div>
				</>
			)}
		</div>
	);
}
