import { NextResponse } from "next/server";
import db from "@/lib/db";
import { authorizeRole } from "@/lib/apiAuth";

// PUT: Update an existing class
export async function PUT(request, { params }) {
	try {
		const { user, response } = await authorizeRole(["teacher"]);

		if (response) return response;

		const { id } = await params;
		const classId = Number(id);

		if (!Number.isInteger(classId) || classId <= 0) {
			return NextResponse.json(
				{
					success: false,
					message: "Invalid class ID.",
				},
				{ status: 400 },
			);
		}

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
			`UPDATE classes
             SET class_name = ?, description = ?
             WHERE id = ? AND teacher_id = ?`,
			[className, description, classId, user.id],
		);

		if (result.affectedRows === 0) {
			return NextResponse.json(
				{
					success: false,
					message: "Class not found.",
				},
				{ status: 404 },
			);
		}

		return NextResponse.json({
			success: true,
			message: "Class updated successfully.",
			class: {
				id: classId,
				class_name: className,
				description,
			},
		});
	} catch (error) {
		console.error("Update Class Error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Failed to update class.",
			},
			{ status: 500 },
		);
	}
}

// DELETE: Delete an existing class
export async function DELETE(request, { params }) {
	try {
		const { user, response } = await authorizeRole(["teacher"]);

		if (response) return response;

		const { id } = await params;
		const classId = Number(id);

		if (!Number.isInteger(classId) || classId <= 0) {
			return NextResponse.json(
				{
					success: false,
					message: "Invalid class ID.",
				},
				{ status: 400 },
			);
		}

		const [result] = await db.query(
			`DELETE FROM classes
             WHERE id = ? AND teacher_id = ?`,
			[classId, user.id],
		);

		if (result.affectedRows === 0) {
			return NextResponse.json(
				{
					success: false,
					message: "Class not found.",
				},
				{ status: 404 },
			);
		}

		return NextResponse.json({
			success: true,
			message: "Class deleted successfully.",
		});
	} catch (error) {
		console.error("Delete Class Error:", error);

		if (
			error.code === "ER_ROW_IS_REFERENCED_2" ||
			error.code === "ER_ROW_IS_REFERENCED"
		) {
			return NextResponse.json(
				{
					success: false,
					message: "This class cannot be deleted because it has existing enrollments or attendance records.",
				},
				{ status: 409 },
			);
		}

		return NextResponse.json(
			{
				success: false,
				message: "Failed to delete class.",
			},
			{ status: 500 },
		);
	}
}
