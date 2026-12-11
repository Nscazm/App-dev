import { NextResponse } from "next/server";
import db from "@/lib/db";
import { authorizeRole } from "@/lib/apiAuth";

export async function GET(request) {
	try {
		// Only teachers can retrieve attendance data
		const { user, response } = await authorizeRole(["teacher"]);

		if (response) return response;

		// Get query parameters
		const { searchParams } = new URL(request.url);

		const classId = Number(searchParams.get("class_id"));
		const date = searchParams.get("date");

		// Validate class ID
		if (!Number.isInteger(classId) || classId <= 0) {
			return NextResponse.json(
				{
					success: false,
					message: "A valid class ID is required.",
				},
				{ status: 400 },
			);
		}

		// Validate date format and calendar date
		if (
			!date ||
			!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
			new Date(`${date}T00:00:00.000Z`)
				.toISOString()
				.slice(0, 10) !== date
		) {
			return NextResponse.json(
				{
					success: false,
					message: "A valid date is required (YYYY-MM-DD).",
				},
				{ status: 400 },
			);
		}

		// Verify class ownership
		const [classes] = await db.query(
			`SELECT id, class_name
             FROM classes
             WHERE id = ? AND teacher_id = ?`,
			[classId, user.id],
		);

		if (classes.length === 0) {
			return NextResponse.json(
				{
					success: false,
					message: "Class not found or access denied.",
				},
				{ status: 404 },
			);
		}

		// Retrieve enrolled students and their attendance
		const [students] = await db.query(
			`SELECT
                u.id AS student_id,
                u.first_name,
                u.last_name,
                u.email,
                a.id AS attendance_id,
                a.status,
                a.remarks
             FROM enrollments e
             INNER JOIN users u
                ON e.student_id = u.id
             LEFT JOIN attendance a
                ON a.student_id = e.student_id
                AND a.class_id = e.class_id
                AND a.attendance_date = ?
             WHERE e.class_id = ?
             ORDER BY u.last_name ASC, u.first_name ASC`,
			[date, classId],
		);

		return NextResponse.json({
			success: true,
			class: classes[0],
			attendance_date: date,
			total_students: students.length,
			students,
		});
	} catch (error) {
		console.error("Get Attendance Error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Failed to retrieve attendance records.",
			},
			{ status: 500 },
		);
	}
}

export async function POST(request) {
	try {
		// Only teachers can record attendance
		const { user, response } = await authorizeRole(["teacher"]);

		if (response) return response;

		const body = await request.json();

		const { class_id, attendance_date, students } = body;

		// Validate class ID
		const classId = Number(class_id);

		if (!Number.isInteger(classId) || classId <= 0) {
			return NextResponse.json(
				{
					success: false,
					message: "A valid class ID is required.",
				},
				{ status: 400 },
			);
		}

		// Validate attendance date
		if (
			!attendance_date ||
			!/^\d{4}-\d{2}-\d{2}$/.test(attendance_date) ||
			new Date(`${attendance_date}T00:00:00.000Z`)
				.toISOString()
				.slice(0, 10) !== attendance_date
		) {
			return NextResponse.json(
				{
					success: false,
					message: "A valid attendance date is required.",
				},
				{ status: 400 },
			);
		}

		// Validate students array
		if (!Array.isArray(students) || students.length === 0) {
			return NextResponse.json(
				{
					success: false,
					message: "At least one student is required.",
				},
				{ status: 400 },
			);
		}

		const [classes] = await db.query(
			`SELECT id, class_name FROM classes
	        WHERE id = ? AND teacher_id = ?`,
			[classId, user.id],
		);
		if (classes.length === 0) {
			return NextResponse.json(
				{
					success: false,
					message: "Class not found or access denied.",
				},
				{ status: 404 },
			);
		}

		const allowedStatuses = ["Present", "Absent", "Late", "Excused"];

		// Validate all student entries
		const studentIds = [];

		for (const student of students) {
			const studentId = Number(student.student_id);

			if (
				!Number.isInteger(studentId) ||
				studentId <= 0 ||
				!allowedStatuses.includes(student.status)
			) {
				return NextResponse.json(
					{
						success: false,
						message: "Invalid student ID or attendance status.",
					},
					{ status: 400 },
				);
			}

			if (studentIds.includes(studentId)) {
				return NextResponse.json(
					{
						success: false,
						message: "Duplicate student entries are not allowed.",
					},
					{ status: 400 },
				);
			}

			if (
				student.remarks !== undefined &&
				student.remarks !== null &&
				typeof student.remarks !== "string"
			) {
				return NextResponse.json(
					{
						success: false,
						message: "Remarks must be text.",
					},
					{ status: 400 },
				);
			}

			studentIds.push(studentId);
		}

		// Verify that all students are enrolled in this class
		const placeholders = studentIds.map(() => "?").join(",");

		const [enrolledStudents] = await db.query(
			`SELECT student_id
             FROM enrollments
             WHERE class_id = ?
             AND student_id IN (${placeholders})`,
			[classId, ...studentIds],
		);

		if (enrolledStudents.length !== studentIds.length) {
			return NextResponse.json(
				{
					success: false,
					message: "One or more students are not enrolled in this class.",
				},
				{ status: 400 },
			);
		}

		// Save attendance and create notifications using a transaction
		const connection = await db.getConnection();

		try {
			await connection.beginTransaction();

			for (const student of students) {
				const studentId = Number(student.student_id);

				// Check if attendance already exists
				const [existingAttendance] = await connection.query(
					`SELECT id
             FROM attendance
             WHERE student_id = ?
             AND class_id = ?
             AND attendance_date = ?
             LIMIT 1`,
					[studentId, classId, attendance_date],
				);

				// Insert or update attendance
				await connection.query(
					`INSERT INTO attendance
                (student_id, class_id, attendance_date, status, remarks)
             VALUES (?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                status = VALUES(status),
                remarks = VALUES(remarks)`,
					[
						studentId,
						classId,
						attendance_date,
						student.status,
						student.remarks?.trim() || null,
					],
				);

				// Create notification only for new attendance records
				if (existingAttendance.length === 0) {
					await connection.query(
						`INSERT INTO notifications
                    (user_id, title, message, is_read)
                 VALUES (?, ?, ?, 0)`,
						[
							studentId,
							"Attendance Recorded",
							`Your attendance for ${classes[0].class_name} on ${attendance_date} was recorded as ${student.status}.`,
						],
					);
				}
			}

			await connection.commit();
		} catch (error) {
			await connection.rollback();
			throw error;
		} finally {
			connection.release();
		}
		return NextResponse.json({
			success: true,
			message: "Attendance successfully recorded.",
			total_records: students.length,
		});
	} catch (error) {
		console.error("Save Attendance Error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Failed to save attendance records.",
			},
			{ status: 500 },
		);
	}
}
