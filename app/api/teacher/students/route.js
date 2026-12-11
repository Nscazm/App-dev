import { NextResponse } from "next/server";
import db from "@/lib/db";
import { authorizeRole } from "@/lib/apiAuth";

export async function GET() {
	try {
		// Allow teachers only
		const { user, response } = await authorizeRole(["teacher"]);

		if (response) return response;

		// Retrieve students enrolled in the teacher's classes
		const [students] = await db.query(
			`SELECT
                u.id AS student_id,
                u.first_name,
                u.last_name,
                u.email,
                c.id AS class_id,
                c.class_name,
                e.enrolled_at
            FROM enrollments e
            INNER JOIN users u
                ON e.student_id = u.id
            INNER JOIN classes c
                ON e.class_id = c.id
            WHERE c.teacher_id = ?
            ORDER BY u.last_name ASC, u.first_name ASC`,
			[user.id],
		);

		return NextResponse.json({
			success: true,
			total_students: students.length,
			students,
		});
	} catch (error) {
		console.error("Get Teacher Students Error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Failed to retrieve students.",
			},
			{ status: 500 },
		);
	}
}
