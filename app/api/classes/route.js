import { NextResponse } from "next/server";
import db from "@/lib/db";
import { authorizeRole } from "@/lib/apiAuth";

// GET: Retrieve classes created by the authenticated teacher
export async function GET() {
	try {
		const { user, response } = await authorizeRole(["teacher"]);

		if (response) return response;

		const [classes] = await db.query(
			`SELECT id, class_name, description, created_at
             FROM classes
             WHERE teacher_id = ?
             ORDER BY created_at DESC`,
			[user.id],
		);

		return NextResponse.json({
			success: true,
			classes,
		});
	} catch (error) {
		console.error("Get Classes Error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Failed to retrieve classes.",
			},
			{ status: 500 },
		);
	}
}

// POST: Create a new class
export async function POST(request) {
	try {
		const { user, response } = await authorizeRole(["teacher"]);

		if (response) return response;

		const body = await request.json();

		const className = body.class_name?.trim();
		const description = body.description?.trim() || null;

		if (!className) {
			return NextResponse.json(
				{
					success: false,
					message: "Class name is required.",
				},
				{ status: 400 },
			);
		}

		const [result] = await db.query(
			`INSERT INTO classes (teacher_id, class_name, description)
             VALUES (?, ?, ?)`,
			[user.id, className, description],
		);

		return NextResponse.json(
			{
				success: true,
				message: "Class created successfully.",
				class: {
					id: result.insertId,
					class_name: className,
					description,
				},
			},
			{ status: 201 },
		);
	} catch (error) {
		console.error("Create Class Error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Failed to create class.",
			},
			{ status: 500 },
		);
	}
}
