import { NextResponse } from "next/server";
import db from "@/lib/db";
import { authorizeRole } from "@/lib/apiAuth";

// GET: Retrieve attendance report for a class
export async function GET(request) {
	try {
		const { user, response } = await authorizeRole(["teacher"]);

		if (response) return response;

		const { searchParams } = new URL(request.url);

		const classId = Number(searchParams.get("class_id"));

		if (!Number.isInteger(classId) || classId <= 0) {
			return NextResponse.json(
				{
					success: false,
					message: "A valid class ID is required.",
				},
				{ status: 400 },
			);
		}

		// Verify that the class belongs to the teacher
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
					message: "Class not found.",
				},
				{ status: 404 },
			);
		}

		// Retrieve attendance summaries for enrolled students
		const [students] = await db.query(
			`SELECT
                u.id AS student_id,
                u.first_name,
                u.last_name,
                u.email,

                COUNT(a.id) AS total_records,

                SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END)
                    AS present_count,

                SUM(CASE WHEN a.status = 'Absent' THEN 1 ELSE 0 END)
                    AS absent_count,

                SUM(CASE WHEN a.status = 'Late' THEN 1 ELSE 0 END)
                    AS late_count,

                SUM(CASE WHEN a.status = 'Excused' THEN 1 ELSE 0 END)
                    AS excused_count,

                ROUND(
                    100.0 * SUM(
                        CASE WHEN a.status IN ('Present', 'Late')
                        THEN 1 ELSE 0 END
                    ) / NULLIF(COUNT(a.id), 0),
                    2
                ) AS attendance_percentage

            FROM enrollments e

            INNER JOIN users u
                ON e.student_id = u.id

            LEFT JOIN attendance a
                ON a.student_id = e.student_id
                AND a.class_id = e.class_id

            WHERE e.class_id = ?

            GROUP BY u.id, u.first_name, u.last_name, u.email

            ORDER BY u.last_name ASC, u.first_name ASC`,
			[classId],
		);

		return NextResponse.json({
			success: true,
			class: classes[0],
			total_students: students.length,
			students,
		});
	} catch (error) {
		console.error("Teacher Attendance Report Error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Failed to retrieve attendance report.",
			},
			{ status: 500 },
		);
	}
}
