import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import db from "@/lib/db";

export async function POST(request) {
	try {
		const body = await request.json();

		const { first_name, last_name, email, password, role } = body;

		// Validate required fields
		if (!first_name || !last_name || !email || !password || !role) {
			return NextResponse.json(
				{
					success: false,
					message: "All fields are required.",
				},
				{ status: 400 },
			);
		}

		// Validate role
		if (!["teacher", "student"].includes(role)) {
			return NextResponse.json(
				{
					success: false,
					message: "Invalid account role.",
				},
				{ status: 400 },
			);
		}

		// Validate password
		if (password.length < 8) {
			return NextResponse.json(
				{
					success: false,
					message: "Password must be at least 8 characters.",
				},
				{ status: 400 },
			);
		}

		// Check existing email
		const [existingUser] = await db.query(
			"SELECT id FROM users WHERE email = ?",
			[email],
		);

		if (existingUser.length > 0) {
			return NextResponse.json(
				{
					success: false,
					message: "Email already registered.",
				},
				{ status: 409 },
			);
		}

		// Hash password
		const hashedPassword = await bcrypt.hash(password, 12);

		// Insert user
		const [result] = await db.query(
			`INSERT INTO users
            (first_name, last_name, email, password, role)
            VALUES (?, ?, ?, ?, ?)`,
			[first_name, last_name, email, hashedPassword, role],
		);

		return NextResponse.json(
			{
				success: true,
				message: "Account created successfully!",
				user: {
					id: result.insertId,
					first_name,
					last_name,
					email,
					role,
				},
			},
			{ status: 201 },
		);
	} catch (error) {
		console.error("Registration Error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Registration failed.",
			},
			{ status: 500 },
		);
	}
}
