import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { SignJWT } from "jose";
import db from "@/lib/db";

export async function POST(request) {
	try {
		const body = await request.json();

		const { email, password } = body;

		// Validate required fields
		if (!email || !password) {
			return NextResponse.json(
				{
					success: false,
					message: "Email and password are required.",
				},
				{ status: 400 },
			);
		}

		// Find user
		const [users] = await db.query(
			"SELECT * FROM users WHERE email = ?",
			[email],
		);

		if (users.length === 0) {
			return NextResponse.json(
				{
					success: false,
					message: "Invalid email or password.",
				},
				{ status: 401 },
			);
		}

		const user = users[0];

		// Verify password
		const isPasswordValid = await bcrypt.compare(
			password,
			user.password,
		);

		if (!isPasswordValid) {
			return NextResponse.json(
				{
					success: false,
					message: "Invalid email or password.",
				},
				{ status: 401 },
			);
		}

		// Generate JWT
		const secret = new TextEncoder().encode(process.env.JWT_SECRET);

		const token = await new SignJWT({
			id: user.id,
			email: user.email,
			role: user.role,
		})
			.setProtectedHeader({ alg: "HS256" })
			.setIssuedAt()
			.setExpirationTime("1d")
			.sign(secret);

		// Create response
		const response = NextResponse.json({
			success: true,
			message: "Login successful!",
			user: {
				id: user.id,
				first_name: user.first_name,
				last_name: user.last_name,
				email: user.email,
				role: user.role,
			},
		});

		// Store JWT in HTTP-only cookie
		response.cookies.set("token", token, {
			httpOnly: true,
			secure: process.env.NODE_ENV === "production",
			sameSite: "lax",
			path: "/",
			maxAge: 60 * 60 * 24,
		});

		return response;
	} catch (error) {
		console.error("Login Error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Login failed. Please try again.",
			},
			{ status: 500 },
		);
	}
}
