"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./classes.module.css";

export default function TeacherClasses() {
	const router = useRouter();

	const [classes, setClasses] = useState([]);
	const [showForm, setShowForm] = useState(false);
	const [editingClass, setEditingClass] = useState(null);

	const [className, setClassName] = useState("");
	const [description, setDescription] = useState("");

	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");

	// Enrolled students states
	const [selectedClass, setSelectedClass] = useState(null);
	const [students, setStudents] = useState([]);
	const [loadingStudents, setLoadingStudents] = useState(false);

	useEffect(() => {
		let ignore = false;

		async function loadClasses() {
			try {
				const response = await fetch("/api/classes", {
					method: "GET",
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
					setClasses(data.classes);
				}
			} catch (error) {
				if (!ignore) setError(error.message);
			} finally {
				if (!ignore) setLoading(false);
			}
		}

		loadClasses();

		return () => {
			ignore = true;
		};
	}, []);

	// Open create form
	function openCreateForm() {
		setEditingClass(null);
		setClassName("");
		setDescription("");
		setError("");
		setShowForm(true);
	}

	// Open edit form
	function openEditForm(classItem) {
		setEditingClass(classItem);
		setClassName(classItem.class_name);
		setDescription(classItem.description || "");
		setError("");
		setShowForm(true);
	}

	// Create or update class
	async function handleSubmit(event) {
		event.preventDefault();

		if (!className.trim()) {
			setError("Class name is required.");
			return;
		}

		try {
			setSaving(true);
			setError("");

			const isEditing = Boolean(editingClass);

			const url = isEditing
				? `/api/classes/${editingClass.id}`
				: "/api/classes";

			const response = await fetch(url, {
				method: isEditing ? "PUT" : "POST",
				headers: {
					"Content-Type": "application/json",
				},
				credentials: "include",
				body: JSON.stringify({
					class_name: className,
					description,
				}),
			});

			const data = await response.json();

			if (!response.ok) {
				throw new Error(
					data.message || "Failed to save class.",
				);
			}

			if (isEditing) {
				setClasses((previous) =>
					previous.map((item) =>
						item.id === editingClass.id
							? { ...item, ...data.class }
							: item,
					),
				);
			} else {
				setClasses((previous) => [data.class, ...previous]);
			}

			setShowForm(false);
			setEditingClass(null);
			setClassName("");
			setDescription("");
		} catch (error) {
			setError(error.message);
		} finally {
			setSaving(false);
		}
	}

	// Delete class
	async function handleDelete(classId) {
		const confirmed = window.confirm(
			"Are you sure you want to delete this class?",
		);

		if (!confirmed) return;

		try {
			setError("");

			const response = await fetch(`/api/classes/${classId}`, {
				method: "DELETE",
				credentials: "include",
			});

			const data = await response.json();

			if (!response.ok) {
				throw new Error(
					data.message || "Failed to delete class.",
				);
			}

			setClasses((previous) =>
				previous.filter((item) => item.id !== classId),
			);
		} catch (error) {
			setError(error.message);
		}
	}

	// Retrieve students enrolled in a class
	async function handleViewStudents(classItem) {
		try {
			setSelectedClass(classItem);
			setStudents([]);
			setLoadingStudents(true);
			setError("");

			const response = await fetch(
				`/api/classes/${classItem.id}/students`,
				{
					method: "GET",
					credentials: "include",
				},
			);

			const data = await response.json();

			if (!response.ok) {
				throw new Error(
					data.message || "Failed to retrieve students.",
				);
			}

			setStudents(data.students);
		} catch (error) {
			setError(error.message);
		} finally {
			setLoadingStudents(false);
		}
	}

	return (
		<div className={styles.container}>
			<main className={styles.main}>
				<div className={styles.header}>
					<div>
						<h1>My Classes</h1>
						<p>Manage and organize your classes.</p>
					</div>

					<button
						className={styles.createButton}
						onClick={openCreateForm}
					>
						+ Create Class
					</button>
				</div>

				{error && !showForm && (
					<p className={styles.error} role="alert">
						{error}
					</p>
				)}

				{loading ? (
					<p>Loading classes...</p>
				) : (
					<section className={styles.classGrid}>
						{classes.length > 0 ? (
							classes.map((classItem) => (
								<div
									key={classItem.id}
									className={
										styles.classCard
									}
								>
									<div
										className={
											styles.cardHeader
										}
									>
										<h2>
											{
												classItem.class_name
											}
										</h2>
										<span>
											Class #
											{classItem.id}
										</span>
									</div>

									<p>
										{classItem.description ||
											"No description provided."}
									</p>

									<div
										className={
											styles.cardFooter
										}
									>
										<span>
											Created:{" "}
											{classItem.created_at
												? new Date(
														classItem.created_at,
													).toLocaleDateString()
												: "Recently"}
										</span>
									</div>

									<div
										className={
											styles.cardActions
										}
									>
										{/* View Class Overview */}
										<button
											className={
												styles.viewButton
											}
											onClick={() =>
												router.push(
													`/teacher/classes/${classItem.id}/overview`,
												)
											}
										>
											View Overview
										</button>

										{/* View Enrolled Students */}
										<button
											className={
												styles.viewButton
											}
											onClick={() =>
												handleViewStudents(
													classItem,
												)
											}
										>
											View Students
										</button>

										<button
											className={
												styles.editButton
											}
											onClick={() =>
												openEditForm(
													classItem,
												)
											}
										>
											Edit
										</button>

										<button
											className={
												styles.deleteButton
											}
											onClick={() =>
												handleDelete(
													classItem.id,
												)
											}
										>
											Delete
										</button>
									</div>
								</div>
							))
						) : (
							<div className={styles.empty}>
								<h2>No Classes Yet</h2>
								<p>
									Create your first class to
									get started.
								</p>
							</div>
						)}
					</section>
				)}
			</main>

			{/* Create / Edit Modal */}
			{showForm && (
				<div className={styles.modalOverlay}>
					<div className={styles.modal}>
						<div className={styles.modalHeader}>
							<div>
								<h2>
									{editingClass
										? "Edit Class"
										: "Create New Class"}
								</h2>
								<p>
									Enter your class
									information below.
								</p>
							</div>

							<button
								type="button"
								className={styles.closeButton}
								onClick={() =>
									setShowForm(false)
								}
							>
								&times;
							</button>
						</div>

						<form onSubmit={handleSubmit}>
							<div className={styles.formGroup}>
								<label htmlFor="className">
									Class Name
								</label>
								<input
									id="className"
									type="text"
									placeholder="e.g. Web Development"
									value={className}
									onChange={(event) =>
										setClassName(
											event.target
												.value,
										)
									}
									required
								/>
							</div>

							<div className={styles.formGroup}>
								<label htmlFor="description">
									Description
								</label>
								<textarea
									id="description"
									placeholder="Enter class description..."
									value={description}
									onChange={(event) =>
										setDescription(
											event.target
												.value,
										)
									}
									rows="4"
								/>
							</div>

							{error && (
								<p
									className={styles.error}
									role="alert"
								>
									{error}
								</p>
							)}

							<div className={styles.formActions}>
								<button
									type="button"
									className={
										styles.cancelButton
									}
									onClick={() => {
										setShowForm(false);
										setError("");
									}}
								>
									Cancel
								</button>

								<button
									type="submit"
									className={
										styles.saveButton
									}
									disabled={saving}
								>
									{saving
										? "Saving..."
										: editingClass
											? "Save Changes"
											: "Create Class"}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}

			{/* Enrolled Students Modal */}
			{selectedClass && (
				<div className={styles.modalOverlay}>
					<div className={styles.modal}>
						<div className={styles.modalHeader}>
							<div>
								<h2>
									{selectedClass.class_name}
								</h2>
								<p>
									Students enrolled in this
									class.
								</p>
							</div>

							<button
								type="button"
								className={styles.closeButton}
								onClick={() => {
									setSelectedClass(null);
									setStudents([]);
								}}
							>
								&times;
							</button>
						</div>

						{loadingStudents ? (
							<p>Loading students...</p>
						) : students.length > 0 ? (
							<div className={styles.studentList}>
								<p>
									Total Students:{" "}
									<strong>
										{students.length}
									</strong>
								</p>

								{students.map((student) => (
									<div
										key={student.id}
										className={
											styles.studentItem
										}
									>
										<div>
											<h3>
												{
													student.first_name
												}{" "}
												{
													student.last_name
												}
											</h3>
											<p>
												{
													student.email
												}
											</p>
											<small>
												Enrolled:{" "}
												{new Date(
													student.enrolled_at,
												).toLocaleDateString()}
											</small>
										</div>
									</div>
								))}
							</div>
						) : (
							<div className={styles.empty}>
								<h3>No Students Enrolled</h3>
								<p>
									Students who join this
									class will appear here.
								</p>
							</div>
						)}
					</div>
				</div>
			)}
		</div>
	);
}
