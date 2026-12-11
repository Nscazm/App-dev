import { NextResponse } from "next/server";
import { jwtVerify } from "jose";
import db from "@/lib/db";

export async function GET(request) {
	try {
		// Get authentication token
		const token = request.cookies.get("token")?.value;

		if (!token) {
			return NextResponse.json(
				{
					success: false,
					message: "Unauthorized. Please log in.",
				},
				{ status: 401 },
			);
		}

		// Verify JWT
		const secret = new TextEncoder().encode(process.env.JWT_SECRET);

		const { payload } = await jwtVerify(token, secret);

		// Find authenticated user
		const [users] = await db.query(
			`SELECT id, first_name, last_name, email, role
             FROM users
             WHERE id = ?`,
			[payload.id],
		);

		if (users.length === 0) {
			return NextResponse.json(
				{
					success: false,
					message: "User account not found.",
				},
				{ status: 404 },
			);
		}

		return NextResponse.json({
			success: true,
			message: "Authentication successful.",
			user: users[0],
		});
	} catch (error) {
		console.error("Authentication Error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Invalid or expired session.",
			},
			{ status: 401 },
		);
	}
}
