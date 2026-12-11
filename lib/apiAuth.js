import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export async function authorizeRole(allowedRoles) {
	const user = await getCurrentUser();

	// Check authentication
	if (!user) {
		return {
			user: null,
			response: NextResponse.json(
				{
					success: false,
					message: "Unauthorized. Please log in.",
				},
				{ status: 401 },
			),
		};
	}

	// Check authorization
	if (!allowedRoles.includes(user.role)) {
		return {
			user: null,
			response: NextResponse.json(
				{
					success: false,
					message: "Forbidden. You do not have permission.",
				},
				{ status: 403 },
			),
		};
	}

	return {
		user,
		response: null,
	};
}
