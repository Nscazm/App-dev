import { NextResponse } from "next/server";
import db from "@/lib/db";
import { authorizeRole } from "@/lib/apiAuth";

export async function GET() {
	try {
		const { user, response } = await authorizeRole(["student"]);

		if (response) return response;

		const [absences] = await db.query(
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
       AND a.status = 'Absent'
       ORDER BY a.attendance_date DESC`,
			[user.id],
		);

		return NextResponse.json({
			success: true,
			total_absences: absences.length,
			absences,
		});
	} catch (error) {
		console.error("Get Student Absences Error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Failed to retrieve absence records.",
			},
			{ status: 500 },
		);
	}
}
