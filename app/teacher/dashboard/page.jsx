import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import db from "@/lib/db";
import styles from "./dashboard.module.css";

async function DashboardContent() {
	const user = await getCurrentUser();

	// Get the teacher's total classes
	const [classResult] = await db.query(
		`SELECT COUNT(*) AS total_classes
		FROM classes
		WHERE teacher_id = ?`,
		[user.id],
	);

	// Get the total number of unique enrolled students
	const [studentResult] = await db.query(
		`SELECT COUNT(DISTINCT e.student_id) AS total_students
		FROM enrollments e
		INNER JOIN classes c ON e.class_id = c.id
		WHERE c.teacher_id = ?`,
		[user.id],
	);

	// Get today's attendance statistics
	const [attendanceResult] = await db.query(
		`SELECT
			SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) AS present_today,
			SUM(CASE WHEN a.status = 'Absent' THEN 1 ELSE 0 END) AS absent_today
		FROM attendance a
		INNER JOIN classes c ON a.class_id = c.id
		WHERE c.teacher_id = ?
		AND a.attendance_date = CURDATE()`,
		[user.id],
	);

	const totalClasses = Number(classResult[0].total_classes);
	const totalStudents = Number(studentResult[0].total_students);
	const presentToday = Number(attendanceResult[0].present_today || 0);
	const absentToday = Number(attendanceResult[0].absent_today || 0);

	return (
		<main className={styles.main}>
			{/* Welcome Section */}
			<section className={styles.welcome}>
				<div>
					<h1>Welcome back, {user.first_name}!</h1>
					<p>
						Here`s an overview of your classroom
						attendance.
					</p>
				</div>

				<div className={styles.date}>
					{new Date().toLocaleDateString("en-US", {
						weekday: "long",
						year: "numeric",
						month: "long",
						day: "numeric",
					})}
				</div>
			</section>

			{/* Statistics */}
			<section className={styles.statistics}>
				<div className={styles.card}>
					<h3>Total Classes</h3>
					<h1>{totalClasses}</h1>
					<p>Classes you manage</p>
				</div>

				<div className={styles.card}>
					<h3>Total Students</h3>
					<h1>{totalStudents}</h1>
					<p>Students enrolled</p>
				</div>

				<div className={styles.card}>
					<h3>Present Today</h3>
					<h1>{presentToday}</h1>
					<p>Students marked present</p>
				</div>

				<div className={styles.card}>
					<h3>Absent Today</h3>
					<h1>{absentToday}</h1>
					<p>Students marked absent</p>
				</div>
			</section>

			{/* Recent Activity */}
			<section className={styles.activity}>
				<div className={styles.activityHeader}>
					<h2>Recent Activity</h2>
					<p>Your latest classroom attendance updates.</p>
				</div>

				<div className={styles.empty}>
					<h3>No Recent Activity</h3>
					<p>
						Your attendance activities will appear here.
					</p>
				</div>
			</section>
		</main>
	);
}

export default function TeacherDashboard() {
	return (
		<Suspense fallback={<div>Loading dashboard...</div>}>
			<DashboardContent />
		</Suspense>
	);
}
