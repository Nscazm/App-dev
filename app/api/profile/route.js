import { NextResponse } from "next/server";
import db from "@/lib/db";
import { authorizeRole } from "@/lib/apiAuth";

// GET: Retrieve authenticated user's profile
export async function GET() {
	try {
		const { user, response } = await authorizeRole([
			"teacher",
			"student",
		]);

		if (response) return response;

		const [users] = await db.query(
			`SELECT
				id,
				first_name,
				last_name,
				email,
				role,
				created_at
			FROM users
			WHERE id = ?`,
			[user.id],
		);

		if (users.length === 0) {
			return NextResponse.json(
				{
					success: false,
					message: "User profile not found.",
				},
				{ status: 404 },
			);
		}

		return NextResponse.json({
			success: true,
			user: users[0],
		});
	} catch (error) {
		console.error("Get Profile Error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Failed to retrieve profile.",
			},
			{ status: 500 },
		);
	}
}

// PUT: Update authenticated user's profile
export async function PUT(request) {
	try {
		const { user, response } = await authorizeRole([
			"teacher",
			"student",
		]);

		if (response) return response;

		const body = await request.json();

		const first_name = body.first_name?.trim();
		const last_name = body.last_name?.trim();
		const email = body.email?.trim().toLowerCase();

		// Validate required fields
		if (!first_name || !last_name || !email) {
			return NextResponse.json(
				{
					success: false,
					message: "All profile fields are required.",
				},
				{ status: 400 },
			);
		}

		// Validate email format
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

		if (!emailRegex.test(email)) {
			return NextResponse.json(
				{
					success: false,
					message: "Please provide a valid email address.",
				},
				{ status: 400 },
			);
		}

		// Check if email is already used by another account
		const [existingUsers] = await db.query(
			`SELECT id FROM users
			WHERE email = ? AND id != ?`,
			[email, user.id],
		);

		if (existingUsers.length > 0) {
			return NextResponse.json(
				{
					success: false,
					message: "This email address is already registered.",
				},
				{ status: 409 },
			);
		}

		// Update profile
		await db.query(
			`UPDATE users
			SET first_name = ?,
				last_name = ?,
				email = ?
			WHERE id = ?`,
			[first_name, last_name, email, user.id],
		);

		// Retrieve updated profile
		const [updatedUsers] = await db.query(
			`SELECT
				id,
				first_name,
				last_name,
				email,
				role,
				created_at
			FROM users
			WHERE id = ?`,
			[user.id],
		);

		return NextResponse.json({
			success: true,
			message: "Profile updated successfully.",
			user: updatedUsers[0],
		});
	} catch (error) {
		console.error("Update Profile Error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Failed to update profile.",
			},
			{ status: 500 },
		);
	}
}
