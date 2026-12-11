import { NextResponse } from "next/server";
import pool from "@/lib/db";

export async function GET() {
	try {
		console.log("Database object:", pool);
		console.log("Query function:", typeof pool.query);

		const [result] = await pool.query("SELECT 1 AS connected");

		return NextResponse.json({
			success: true,
			message: "Database connection successful!",
			result,
		});
	} catch (error) {
		console.error("Database Error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Database connection failed.",
				error: error.message,
			},
			{ status: 500 },
		);
	}
}
