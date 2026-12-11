"use client";

import { useEffect, useState } from "react";
import styles from "./records.module.css";

export default function StudentRecords() {
	const [records, setRecords] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	// Filter states
	const [search, setSearch] = useState("");
	const [selectedClass, setSelectedClass] = useState("All");
	const [selectedStatus, setSelectedStatus] = useState("All");
	const [selectedDate, setSelectedDate] = useState("");

	useEffect(() => {
		let ignore = false;

		async function fetchRecords() {
			try {
				const response = await fetch("/api/student/records", {
					credentials: "include",
				});

				const data = await response.json();

				if (!response.ok || !data.success) {
					throw new Error(
						data.message ||
							"Failed to retrieve attendance records."
					);
				}

				if (!ignore) {
					setRecords(data.records || []);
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

		fetchRecords();

		return () => {
			ignore = true;
		};
	}, []);

	// Calculate statistics using all records
	const statusCounts = {
		Present: records.filter(
			(record) => record.status === "Present"
		).length,
		Absent: records.filter(
			(record) => record.status === "Absent"
		).length,
		Late: records.filter(
			(record) => record.status === "Late"
		).length,
		Excused: records.filter(
			(record) => record.status === "Excused"
		).length,
	};

	// Get unique class names
	const classes = [
		...new Set(records.map((record) => record.class_name)),
	];

	// Apply filters
	const filteredRecords = records.filter((record) => {
		const matchesSearch =
			record.class_name
				.toLowerCase()
				.includes(search.toLowerCase()) ||
			(record.remarks || "")
				.toLowerCase()
				.includes(search.toLowerCase());

		const matchesClass =
			selectedClass === "All" ||
			record.class_name === selectedClass;

		const matchesStatus =
			selectedStatus === "All" ||
			record.status === selectedStatus;

		const recordDate = new Date(record.attendance_date)
			.toISOString()
			.split("T")[0];

		const matchesDate =
			!selectedDate || recordDate === selectedDate;

		return (
			matchesSearch &&
			matchesClass &&
			matchesStatus &&
			matchesDate
		);
	});

	// Reset all filters
	function handleResetFilters() {
		setSearch("");
		setSelectedClass("All");
		setSelectedStatus("All");
		setSelectedDate("");
	}

	if (loading) {
		return (
			<div className={styles.loading}>
				Loading attendance records...
			</div>
		);
	}

	return (
		<main className={styles.container}>
			<header className={styles.header}>
				<div>
					<h1>Attendance Records</h1>
					<p>
						View and monitor your complete attendance
						history.
					</p>
				</div>
			</header>

			{error && <div className={styles.error}>{error}</div>}

			{!error && (
				<>
					<section className={styles.statistics}>
						{Object.entries(statusCounts).map(
							([status, count]) => (
								<div
									className={styles.statCard}
									key={status}
								>
									<p>{status}</p>
									<h2>{count}</h2>
								</div>
							)
						)}
					</section>

					<section className={styles.content}>
						<div className={styles.sectionHeader}>
							<div>
								<h2>All Records</h2>
								<p>
									Showing {filteredRecords.length} of{" "}
									{records.length} attendance records.
								</p>
							</div>
						</div>

						{/* Search and Filters */}
						<div className={styles.filters}>
							<div className={styles.searchGroup}>
								<label htmlFor="recordSearch">
									Search
								</label>

								<input
									id="recordSearch"
									type="text"
									placeholder="Search class or remarks..."
									value={search}
									onChange={(e) =>
										setSearch(e.target.value)
									}
								/>
							</div>

							<div className={styles.filterGroup}>
								<label htmlFor="classFilter">
									Class
								</label>

								<select
									id="classFilter"
									value={selectedClass}
									onChange={(e) =>
										setSelectedClass(e.target.value)
									}
								>
									<option value="All">
										All Classes
									</option>

									{classes.map((className) => (
										<option
											key={className}
											value={className}
										>
											{className}
										</option>
									))}
								</select>
							</div>

							<div className={styles.filterGroup}>
								<label htmlFor="statusFilter">
									Status
								</label>

								<select
									id="statusFilter"
									value={selectedStatus}
									onChange={(e) =>
										setSelectedStatus(e.target.value)
									}
								>
									<option value="All">
										All Statuses
									</option>
									<option value="Present">Present</option>
									<option value="Absent">Absent</option>
									<option value="Late">Late</option>
									<option value="Excused">Excused</option>
								</select>
							</div>

							<div className={styles.filterGroup}>
								<label htmlFor="dateFilter">
									Date
								</label>

								<input
									id="dateFilter"
									type="date"
									value={selectedDate}
									onChange={(e) =>
										setSelectedDate(e.target.value)
									}
								/>
							</div>

							<button
								type="button"
								className={styles.resetButton}
								onClick={handleResetFilters}
							>
								Reset Filters
							</button>
						</div>

						{/* Attendance Table */}
						{filteredRecords.length === 0 ? (
							<div className={styles.empty}>
								<h3>No Records Found</h3>
								<p>
									No attendance records match your
									search or selected filters.
								</p>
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
										{filteredRecords.map((record) => (
											<tr key={record.id}>
												<td>
													{record.class_name}
												</td>

												<td>
													{new Date(
														`${new Date(record.attendance_date)
															.toISOString()
															.split("T")[0]}T00:00:00`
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
														{record.status}
													</span>
												</td>

												<td>
													{record.remarks || "—"}
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						)}
					</section>
				</>
			)}
		</main>
	);
}