import { NextResponse } from "next/server";
import db from "@/lib/db";
import { authorizeRole } from "@/lib/apiAuth";

export async function GET(request, { params }) {
	try {
		// Allow teachers only
		const { user, response } = await authorizeRole(["teacher"]);

		if (response) return response;

		// Get class ID from URL
		const { id } = await params;
		const classId = Number(id);

		if (!Number.isInteger(classId) || classId <= 0) {
			return NextResponse.json(
				{ success: false, message: "Invalid class ID." },
				{ status: 400 },
			);
		}

		// Verify that this class belongs to the logged-in teacher
		const [classes] = await db.query(
			`SELECT id FROM classes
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

		// Retrieve enrolled students
		const [students] = await db.query(
			`SELECT
                u.id,
                u.first_name,
                u.last_name,
                u.email,
                e.enrolled_at
             FROM enrollments e
             INNER JOIN users u ON e.student_id = u.id
             WHERE e.class_id = ?
             ORDER BY u.last_name ASC, u.first_name ASC`,
			[classId],
		);

		return NextResponse.json({
			success: true,
			total_students: students.length,
			students,
		});
	} catch (error) {
		console.error("Get Enrolled Students Error:", error);

		return NextResponse.json(
			{ success: false, message: "Internal server error." },
			{ status: 500 },
		);
	}
}
