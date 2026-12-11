import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import db from "@/lib/db";
import { authorizeRole } from "@/lib/apiAuth";

export async function PUT(request) {
	try {
		const { user, response } = await authorizeRole([
			"teacher",
			"student",
		]);

		if (response) return response;

		const body = await request.json();

		const { current_password, new_password, confirm_password } = body;

		// Validate required fields
		if (!current_password || !new_password || !confirm_password) {
			return NextResponse.json(
				{
					success: false,
					message: "All password fields are required.",
				},
				{ status: 400 },
			);
		}

		// Validate new password length
		if (new_password.length < 8) {
			return NextResponse.json(
				{
					success: false,
					message: "New password must contain at least 8 characters.",
				},
				{ status: 400 },
			);
		}

		// Check password confirmation
		if (new_password !== confirm_password) {
			return NextResponse.json(
				{
					success: false,
					message: "New passwords do not match.",
				},
				{ status: 400 },
			);
		}

		// Retrieve current password hash
		const [users] = await db.query(
			"SELECT password FROM users WHERE id = ?",
			[user.id],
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

		// Verify current password
		const isPasswordValid = await bcrypt.compare(
			current_password,
			users[0].password,
		);

		if (!isPasswordValid) {
			return NextResponse.json(
				{
					success: false,
					message: "Current password is incorrect.",
				},
				{ status: 400 },
			);
		}

		// Prevent using the same password
		const isSamePassword = await bcrypt.compare(
			new_password,
			users[0].password,
		);

		if (isSamePassword) {
			return NextResponse.json(
				{
					success: false,
					message: "New password must be different from your current password.",
				},
				{ status: 400 },
			);
		}

		// Hash new password
		const hashedPassword = await bcrypt.hash(new_password, 12);

		// Update password
		await db.query("UPDATE users SET password = ? WHERE id = ?", [
			hashedPassword,
			user.id,
		]);

		return NextResponse.json({
			success: true,
			message: "Password changed successfully.",
		});
	} catch (error) {
		console.error("Change Password Error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Failed to change password.",
			},
			{ status: 500 },
		);
	}
}
