"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "./students.module.css";

export default function StudentsPage() {
	const [students, setStudents] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [search, setSearch] = useState("");
	const [selectedClass, setSelectedClass] = useState("all");

	useEffect(() => {
		let ignore = false;

		async function fetchStudents() {
			try {
				const response = await fetch("/api/teacher/students", {
					credentials: "include",
				});

				const data = await response.json();

				if (!response.ok || !data.success) {
					throw new Error(
						data.message || "Failed to load students.",
					);
				}

				if (!ignore) {
					setStudents(data.students || []);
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

		fetchStudents();

		return () => {
			ignore = true;
		};
	}, []);

	// Get unique classes
	const classes = useMemo(() => {
		const uniqueClasses = new Map();

		students.forEach((student) => {
			uniqueClasses.set(student.class_id, student.class_name);
		});

		return Array.from(uniqueClasses, ([id, name]) => ({
			id,
			name,
		}));
	}, [students]);

	// Remove duplicate students from the displayed list
	const uniqueStudents = useMemo(() => {
		const studentMap = new Map();

		students.forEach((student) => {
			if (!studentMap.has(student.student_id)) {
				studentMap.set(student.student_id, {
					...student,
					classes: [],
				});
			}

			studentMap.get(student.student_id).classes.push({
				id: student.class_id,
				name: student.class_name,
			});
		});

		return Array.from(studentMap.values());
	}, [students]);

	// Search and filter students
	const filteredStudents = useMemo(() => {
		return uniqueStudents.filter((student) => {
			const fullName =
				`${student.first_name} ${student.last_name}`.toLowerCase();

			const matchesSearch =
				fullName.includes(search.toLowerCase()) ||
				student.email
					.toLowerCase()
					.includes(search.toLowerCase());

			const matchesClass =
				selectedClass === "all" ||
				student.classes.some(
					(classItem) =>
						String(classItem.id) === selectedClass,
				);

			return matchesSearch && matchesClass;
		});
	}, [uniqueStudents, search, selectedClass]);

	if (loading) {
		return <div className={styles.loading}>Loading students...</div>;
	}

	return (
		<main className={styles.container}>
			<header className={styles.header}>
				<div>
					<h1>Students</h1>
					<p>Manage students enrolled in your classes.</p>
				</div>
			</header>

			{error && <div className={styles.error}>{error}</div>}

			<section className={styles.stats}>
				<div className={styles.statCard}>
					<span>Total Students</span>
					<h2>{uniqueStudents.length}</h2>
				</div>

				<div className={styles.statCard}>
					<span>Total Classes</span>
					<h2>{classes.length}</h2>
				</div>
			</section>

			<section className={styles.contentCard}>
				<div className={styles.toolbar}>
					<div className={styles.searchBox}>
						<input
							type="text"
							placeholder="Search by student name or email..."
							value={search}
							onChange={(event) =>
								setSearch(event.target.value)
							}
						/>
					</div>

					<div className={styles.filterBox}>
						<select
							value={selectedClass}
							onChange={(event) =>
								setSelectedClass(
									event.target.value,
								)
							}
						>
							<option value="all">
								All Classes
							</option>

							{classes.map((classItem) => (
								<option
									key={classItem.id}
									value={classItem.id}
								>
									{classItem.name}
								</option>
							))}
						</select>
					</div>
				</div>

				<div className={styles.tableWrapper}>
					<table className={styles.table}>
						<thead>
							<tr>
								<th>Student Name</th>
								<th>Email</th>
								<th>Enrolled Classes</th>
								<th>Enrollment Date</th>
							</tr>
						</thead>

						<tbody>
							{filteredStudents.length > 0 ? (
								filteredStudents.map(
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
												<div
													className={
														styles.classList
													}
												>
													{student.classes
														.filter(
															(
																classItem,
																index,
																array,
															) =>
																array.findIndex(
																	(
																		item,
																	) =>
																		item.id ===
																		classItem.id,
																) ===
																index,
														)
														.map(
															(
																classItem,
															) => (
																<span
																	key={
																		classItem.id
																	}
																>
																	{
																		classItem.name
																	}
																</span>
															),
														)}
												</div>
											</td>

											<td>
												{new Date(
													student.enrolled_at,
												).toLocaleDateString()}
											</td>
										</tr>
									),
								)
							) : (
								<tr>
									<td
										colSpan="4"
										className={
											styles.empty
										}
									>
										No students found.
									</td>
								</tr>
							)}
						</tbody>
					</table>
				</div>

				<div className={styles.footer}>
					Showing {filteredStudents.length} of{" "}
					{uniqueStudents.length} students
				</div>
			</section>
		</main>
	);
}
