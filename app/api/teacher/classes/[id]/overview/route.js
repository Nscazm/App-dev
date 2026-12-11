import { NextResponse } from "next/server";
import db from "@/lib/db";
import { authorizeRole } from "@/lib/apiAuth";

export async function GET(request, { params }) {
	try {
		// Allow teachers only
		const { user, response } = await authorizeRole(["teacher"]);

		if (response) return response;

		const { id } = await params;
		const classId = Number(id);

		// Validate class ID
		if (!Number.isInteger(classId) || classId <= 0) {
			return NextResponse.json(
				{
					success: false,
					message: "Invalid class ID.",
				},
				{ status: 400 },
			);
		}

		// Retrieve class details and verify ownership
		const [classes] = await db.query(
			`SELECT
                id,
                class_name,
                description,
                created_at
             FROM classes
             WHERE id = ?
             AND teacher_id = ?`,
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

		// Retrieve enrollment statistics
		const [enrollmentStats] = await db.query(
			`SELECT
                COUNT(*) AS total_students
             FROM enrollments
             WHERE class_id = ?`,
			[classId],
		);

		// Retrieve attendance statistics
		const [attendanceStats] = await db.query(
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
             WHERE class_id = ?`,
			[classId],
		);

		// Retrieve the five most recent attendance records
		const [recentRecords] = await db.query(
			`SELECT
                a.id,
                a.attendance_date,
                a.status,
                a.remarks,
                u.first_name,
                u.last_name
             FROM attendance a
             INNER JOIN users u ON a.student_id = u.id
             WHERE a.class_id = ?
             ORDER BY a.attendance_date DESC, a.id DESC
             LIMIT 5`,
			[classId],
		);

		const enrollment = enrollmentStats[0];
		const attendance = attendanceStats[0];

		return NextResponse.json({
			success: true,
			class: classes[0],
			statistics: {
				total_students: Number(enrollment.total_students),
				total_records: Number(attendance.total_records),
				present: Number(attendance.present || 0),
				absent: Number(attendance.absent || 0),
				late: Number(attendance.late || 0),
				excused: Number(attendance.excused || 0),
				attendance_percentage:
					attendance.attendance_percentage !== null
						? Number(attendance.attendance_percentage)
						: null,
			},
			recent_records: recentRecords,
		});
	} catch (error) {
		console.error("Teacher Class Overview Error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Failed to retrieve class overview.",
			},
			{ status: 500 },
		);
	}
}
