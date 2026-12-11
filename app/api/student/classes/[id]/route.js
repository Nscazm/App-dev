import { NextResponse } from "next/server";
import db from "@/lib/db";
import { authorizeRole } from "@/lib/apiAuth";

export async function GET(request, { params }) {
	try {
		// Allow students only
		const { user, response } = await authorizeRole(["student"]);

		if (response) return response;

		const { id } = await params;
		const classId = Number(id);

		if (!Number.isInteger(classId) || classId <= 0) {
			return NextResponse.json(
				{
					success: false,
					message: "Invalid class ID.",
				},
				{ status: 400 },
			);
		}

		// Retrieve class details only if the student is enrolled
		const [classes] = await db.query(
			`SELECT
                c.id,
                c.class_name,
                c.description,
                c.created_at,
                e.enrolled_at,
                t.first_name AS teacher_first_name,
                t.last_name AS teacher_last_name
             FROM enrollments e
             INNER JOIN classes c ON e.class_id = c.id
             INNER JOIN users t ON c.teacher_id = t.id
             WHERE e.student_id = ?
             AND c.id = ?`,
			[user.id, classId],
		);

		if (classes.length === 0) {
			return NextResponse.json(
				{
					success: false,
					message: "Class not found or you are not enrolled in this class.",
				},
				{ status: 404 },
			);
		}

		const classDetails = classes[0];

		// Retrieve attendance summary for this class
		const [attendance] = await db.query(
			`SELECT
                COUNT(*) AS total_records,
                SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) AS present,
                SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END) AS absent,
                SUM(CASE WHEN status = 'Late' THEN 1 ELSE 0 END) AS late,
                SUM(CASE WHEN status = 'Excused' THEN 1 ELSE 0 END) AS excused,
                ROUND(
                    100.0 * SUM(
                        CASE
                            WHEN status IN ('Present', 'Late') THEN 1
                            ELSE 0
                        END
                    ) / NULLIF(COUNT(*), 0),
                    2
                ) AS attendance_percentage
             FROM attendance
             WHERE student_id = ?
             AND class_id = ?`,
			[user.id, classId],
		);

		// Retrieve attendance history for this class
		const [attendanceHistory] = await db.query(
			`SELECT
                id,
                attendance_date,
                status,
                remarks,
                created_at
            FROM attendance
            WHERE student_id = ?
            AND class_id = ?
            ORDER BY attendance_date DESC, id DESC`,
			[user.id, classId],
		);
		const statistics = attendance[0];

		return NextResponse.json({
			attendance_history: attendanceHistory,
			success: true,
			class: classDetails,
			attendance: {
				total_records: Number(statistics.total_records),
				present: Number(statistics.present || 0),
				absent: Number(statistics.absent || 0),
				late: Number(statistics.late || 0),
				excused: Number(statistics.excused || 0),
				attendance_percentage:
					statistics.attendance_percentage !== null
						? Number(statistics.attendance_percentage)
						: null,
			},
		});
	} catch (error) {
		console.error("Student Class Details Error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Failed to retrieve class details.",
			},
			{ status: 500 },
		);
	}
}
