import { NextResponse } from "next/server";
import db from "@/lib/db";
import { authorizeRole } from "@/lib/apiAuth";

export async function GET(request) {
	try {
		const { user, response } = await authorizeRole(["student"]);

		if (response) return response;

		const { searchParams } = new URL(request.url);

		const month = Number(searchParams.get("month"));
		const year = Number(searchParams.get("year"));

		if (
			!Number.isInteger(month) ||
			month < 1 ||
			month > 12 ||
			!Number.isInteger(year) ||
			year < 2000 ||
			year > 2100
		) {
			return NextResponse.json(
				{
					success: false,
					message: "Invalid month or year.",
				},
				{ status: 400 },
			);
		}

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
             AND MONTH(a.attendance_date) = ?
             AND YEAR(a.attendance_date) = ?
             ORDER BY a.attendance_date ASC`,
			[user.id, month, year],
		);

		return NextResponse.json({
			success: true,
			month,
			year,
			records,
		});
	} catch (error) {
		console.error("Student Attendance Calendar Error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Failed to retrieve attendance calendar.",
			},
			{ status: 500 },
		);
	}
}
