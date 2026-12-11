import { NextResponse } from "next/server";
import db from "@/lib/db";
import { authorizeRole } from "@/lib/apiAuth";

export async function GET() {
	try {
		// Allow students only
		const { user, response } = await authorizeRole(["student"]);

		if (response) return response;

		// Calculate overall attendance percentage
		const [attendancePercentage] = await db.query(
			`SELECT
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
            WHERE student_id = ?`,
			[user.id],
		);
		// Get total enrolled classes
		const [classResult] = await db.query(
			`SELECT COUNT(*) AS total_classes
             FROM enrollments
             WHERE student_id = ?`,
			[user.id],
		);

		// Get attendance statistics
		const [attendanceResult] = await db.query(
			`SELECT
                COUNT(*) AS total_records,
                SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) AS present,
                SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END) AS absent,
                SUM(CASE WHEN status = 'Late' THEN 1 ELSE 0 END) AS late,
                SUM(CASE WHEN status = 'Excused' THEN 1 ELSE 0 END) AS excused
             FROM attendance
             WHERE student_id = ?`,
			[user.id],
		);

		// Get recent attendance records
		const [recentAttendance] = await db.query(
			`SELECT
                a.id,
                a.attendance_date,
                a.status,
                a.remarks,
                c.id AS class_id,
                c.class_name
             FROM attendance a
             INNER JOIN classes c ON a.class_id = c.id
             WHERE a.student_id = ?
             ORDER BY a.attendance_date DESC, a.id DESC
             LIMIT 5`,
			[user.id],
		);

		const statistics = attendanceResult[0];

		return NextResponse.json({
			success: true,
			dashboard: {
				total_classes: Number(classResult[0].total_classes),
				total_records: Number(statistics.total_records),
				present: Number(statistics.present || 0),
				absent: Number(statistics.absent || 0),
				late: Number(statistics.late || 0),
				excused: Number(statistics.excused || 0),
				attendance_percentage:
					attendancePercentage[0].attendance_percentage !==
					null
						? Number(
								attendancePercentage[0]
									.attendance_percentage,
							)
						: null,
			},
			recent_attendance: recentAttendance,
		});
	} catch (error) {
		console.error("Student Dashboard Error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Failed to retrieve student dashboard.",
			},
			{ status: 500 },
		);
	}
}
