"use client";

import { useEffect, useState } from "react";
import styles from "./attendance.module.css";

export default function AttendancePage() {
	const [classes, setClasses] = useState([]);
	const [selectedClassId, setSelectedClassId] = useState("");
	const [attendanceDate, setAttendanceDate] = useState(
		new Date().toLocaleDateString("en-CA"),
	);

	const [students, setStudents] = useState([]);
	const [loadingClasses, setLoadingClasses] = useState(true);
	const [loadingStudents, setLoadingStudents] = useState(false);
	const [saving, setSaving] = useState(false);

	const [message, setMessage] = useState("");
	const [error, setError] = useState("");

	// Load teacher's classes
	useEffect(() => {
		async function fetchClasses() {
			try {
				const response = await fetch("/api/classes", {
					credentials: "include",
				});

				const data = await response.json();

				if (!response.ok || !data.success) {
					throw new Error(
						data.message || "Failed to load classes.",
					);
				}

				setClasses(data.classes || []);

				if (data.classes?.length > 0) {
					setSelectedClassId(String(data.classes[0].id));
				}
			} catch (err) {
				setError(err.message);
			} finally {
				setLoadingClasses(false);
			}
		}

		fetchClasses();
	}, []);

	// Load students and their attendance records
	useEffect(() => {
		if (!selectedClassId || !attendanceDate) {
			return;
		}

		let ignore = false;

		async function fetchAttendance() {
			setLoadingStudents(true);
			setError("");
			setMessage("");

			try {
				const params = new URLSearchParams({
					class_id: selectedClassId,
					date: attendanceDate,
				});

				const response = await fetch(
					`/api/attendance?${params}`,
					{
						credentials: "include",
					},
				);

				const data = await response.json();

				if (!response.ok || !data.success) {
					throw new Error(
						data.message ||
							"Failed to load attendance.",
					);
				}

				if (!ignore) {
					const formattedStudents = (
						data.students || []
					).map((student) => ({
						student_id: student.student_id,
						first_name: student.first_name,
						last_name: student.last_name,
						email: student.email,
						status: student.status || "Present",
						remarks: student.remarks || "",
					}));

					setStudents(formattedStudents);
				}
			} catch (err) {
				if (!ignore) {
					setError(err.message);
					setStudents([]);
				}
			} finally {
				if (!ignore) {
					setLoadingStudents(false);
				}
			}
		}

		fetchAttendance();

		return () => {
			ignore = true;
		};
	}, [selectedClassId, attendanceDate]);

	// Update an individual student's attendance
	function handleStudentChange(studentId, field, value) {
		setStudents((previousStudents) =>
			previousStudents.map((student) =>
				student.student_id === studentId
					? { ...student, [field]: value }
					: student,
			),
		);
	}

	// Save attendance
	async function handleSaveAttendance() {
		setError("");
		setMessage("");

		if (!selectedClassId) {
			setError("Please select a class.");
			return;
		}

		if (students.length === 0) {
			setError("There are no enrolled students to record.");
			return;
		}

		setSaving(true);

		try {
			const response = await fetch("/api/attendance", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				credentials: "include",
				body: JSON.stringify({
					class_id: Number(selectedClassId),
					attendance_date: attendanceDate,
					students: students.map((student) => ({
						student_id: student.student_id,
						status: student.status,
						remarks: student.remarks,
					})),
				}),
			});

			const data = await response.json();

			if (!response.ok || !data.success) {
				throw new Error(
					data.message || "Failed to save attendance.",
				);
			}

			setMessage(
				data.message || "Attendance successfully recorded.",
			);
		} catch (err) {
			setError(err.message);
		} finally {
			setSaving(false);
		}
	}

	if (loadingClasses) {
		return <div className={styles.loading}>Loading classes...</div>;
	}

	return (
		<main className={styles.container}>
			<div className={styles.header}>
				<div>
					<h1>Attendance Management</h1>
					<p>
						Record and manage your students` attendance.
					</p>
				</div>
			</div>

			<section className={styles.filterCard}>
				<div className={styles.filterGroup}>
					<label htmlFor="class">Select Class</label>

					<select
						id="class"
						value={selectedClassId}
						onChange={(event) =>
							setSelectedClassId(event.target.value)
						}
					>
						{classes.length === 0 && (
							<option value="">
								No classes available
							</option>
						)}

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

				<div className={styles.filterGroup}>
					<label htmlFor="attendanceDate">
						Attendance Date
					</label>

					<input
						id="attendanceDate"
						type="date"
						value={attendanceDate}
						onChange={(event) =>
							setAttendanceDate(event.target.value)
						}
					/>
				</div>
			</section>

			{error && <div className={styles.error}>{error}</div>}
			{message && <div className={styles.success}>{message}</div>}

			<section className={styles.attendanceCard}>
				<div className={styles.tableHeader}>
					<div>
						<h2>Student Attendance</h2>
						<p>
							{students.length} enrolled student
							{students.length !== 1 ? "s" : ""}
						</p>
					</div>

					<button
						className={styles.saveButton}
						onClick={handleSaveAttendance}
						disabled={
							saving ||
							loadingStudents ||
							students.length === 0
						}
					>
						{saving ? "Saving..." : "Save Attendance"}
					</button>
				</div>

				{loadingStudents ? (
					<div className={styles.loading}>
						Loading students...
					</div>
				) : students.length === 0 ? (
					<div className={styles.emptyState}>
						<h3>No Students Found</h3>
						<p>
							There are currently no enrolled
							students in this class.
						</p>
					</div>
				) : (
					<div className={styles.tableWrapper}>
						<table className={styles.table}>
							<thead>
								<tr>
									<th>Student</th>
									<th>Email</th>
									<th>Attendance Status</th>
									<th>Remarks</th>
								</tr>
							</thead>

							<tbody>
								{students.map((student) => (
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
											<select
												className={
													styles.statusSelect
												}
												value={
													student.status
												}
												onChange={(
													event,
												) =>
													handleStudentChange(
														student.student_id,
														"status",
														event
															.target
															.value,
													)
												}
											>
												<option value="Present">
													Present
												</option>
												<option value="Absent">
													Absent
												</option>
												<option value="Late">
													Late
												</option>
												<option value="Excused">
													Excused
												</option>
											</select>
										</td>

										<td>
											<input
												type="text"
												className={
													styles.remarksInput
												}
												placeholder="Optional remarks"
												value={
													student.remarks
												}
												onChange={(
													event,
												) =>
													handleStudentChange(
														student.student_id,
														"remarks",
														event
															.target
															.value,
													)
												}
											/>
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
