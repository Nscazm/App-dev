import { NextResponse } from "next/server";
import db from "@/lib/db";
import { authorizeRole } from "@/lib/apiAuth";

export async function GET() {
	try {
		const { user, response } = await authorizeRole(["student"]);

		if (response) return response;

		const [records] = await db.query(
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
       ORDER BY a.attendance_date DESC, a.id DESC`,
			[user.id],
		);

		return NextResponse.json({
			success: true,
			total_records: records.length,
			records,
		});
	} catch (error) {
		console.error("Get Student Attendance Error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Failed to retrieve attendance records.",
			},
			{ status: 500 },
		);
	}
}
