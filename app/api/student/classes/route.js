import { NextResponse } from "next/server";
import db from "@/lib/db";
import { authorizeRole } from "@/lib/apiAuth";

// GET: Retrieve available classes for students
export async function GET() {
	try {
		const { user, response } = await authorizeRole(["student"]);

		if (response) return response;

		const [classes] = await db.query(
			`SELECT
                c.id,
                c.class_name,
                c.description,
                c.created_at,
                t.first_name AS teacher_first_name,
                t.last_name AS teacher_last_name,
                CASE
                    WHEN e.id IS NOT NULL THEN 1
                    ELSE 0
                END AS is_enrolled
             FROM classes c
             INNER JOIN users t ON c.teacher_id = t.id
             LEFT JOIN enrollments e
                ON e.class_id = c.id
                AND e.student_id = ?
             ORDER BY c.created_at DESC`,
			[user.id],
		);

		return NextResponse.json({
			success: true,
			classes,
		});
	} catch (error) {
		console.error("Get Student Classes Error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Failed to retrieve available classes.",
			},
			{ status: 500 },
		);
	}
}

// POST: Enroll student in a class
export async function POST(request) {
	try {
		const { user, response } = await authorizeRole(["student"]);

		if (response) return response;

		const body = await request.json();
		const classId = Number(body.class_id);

		if (!Number.isInteger(classId) || classId <= 0) {
			return NextResponse.json(
				{
					success: false,
					message: "A valid class ID is required.",
				},
				{ status: 400 },
			);
		}

		// Check whether the class exists
		const [classes] = await db.query(
			`SELECT id, class_name, teacher_id
             FROM classes
             WHERE id = ?`,
			[classId],
		);

		if (classes.length === 0) {
			return NextResponse.json(
				{
					success: false,
					message: "Class not found.",
				},
				{ status: 404 },
			);
		}

		// Check whether the student is already enrolled
		const [existingEnrollment] = await db.query(
			`SELECT id
             FROM enrollments
             WHERE student_id = ? AND class_id = ?`,
			[user.id, classId],
		);

		if (existingEnrollment.length > 0) {
			return NextResponse.json(
				{
					success: false,
					message: "You are already enrolled in this class.",
				},
				{ status: 409 },
			);
		}

		// Create enrollment and notification using a transaction
		const connection = await db.getConnection();

		let result;

		try {
			await connection.beginTransaction();

			// Create enrollment
			const [enrollmentResult] = await connection.query(
				`INSERT INTO enrollments (student_id, class_id)
                 VALUES (?, ?)`,
				[user.id, classId],
			);

			result = enrollmentResult;

			// Notify the teacher
			await connection.query(
				`INSERT INTO notifications
                    (user_id, title, message, is_read)
                 VALUES (?, ?, ?, 0)`,
				[
					classes[0].teacher_id,
					"New Student Enrollment",
					`${user.first_name} ${user.last_name} enrolled in your class "${classes[0].class_name}".`,
				],
			);

			await connection.commit();
		} catch (error) {
			await connection.rollback();
			throw error;
		} finally {
			connection.release();
		}

		return NextResponse.json(
			{
				success: true,
				message: "Successfully enrolled in class.",
				enrollment: {
					id: result.insertId,
					student_id: user.id,
					class_id: classId,
				},
			},
			{ status: 201 },
		);
	} catch (error) {
		console.error("Student Enrollment Error:", error);

		// Handle duplicate enrollment
		if (error.code === "ER_DUP_ENTRY") {
			return NextResponse.json(
				{
					success: false,
					message: "You are already enrolled in this class.",
				},
				{ status: 409 },
			);
		}

		return NextResponse.json(
			{
				success: false,
				message: "Failed to enroll in class.",
			},
			{ status: 500 },
		);
	}
}
