import { cookies } from "next/headers";
import { connection } from "next/server";
import { jwtVerify } from "jose";
import db from "@/lib/db";

export async function getCurrentUser() {
  try {
    // Wait for an actual incoming request before accessing cookies
    await connection();

    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return null;
    }

    const secret = new TextEncoder().encode(process.env.JWT_SECRET);

    const { payload } = await jwtVerify(token, secret);

    const [users] = await db.query(
      `SELECT id, first_name, last_name, email, role
       FROM users
       WHERE id = ?`,
      [payload.id]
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