import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import db from "@/lib/db";

export async function getCurrentUser() {
	try {
		// Retrieve the authentication cookie
		const cookieStore = await cookies();
		const token = cookieStore.get("token")?.value;

		if (!token) {
			return null;
		}

		// Verify the JWT token
		const secret = new TextEncoder().encode(process.env.JWT_SECRET);

		const { payload } = await jwtVerify(token, secret);

		// Retrieve the user from the database
		const [users] = await db.query(
			`SELECT id, first_name, last_name, email, role
			FROM users
			WHERE id = ?`,
			[payload.id],
		);

		if (users.length === 0) {
			return null;
		}

		return users[0];
	} catch (error) {
		console.error("Authentication Error:", error);
		return null;
	}
}
