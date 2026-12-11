import { NextResponse } from "next/server";
import db from "@/lib/db";
import { authorizeRole } from "@/lib/apiAuth";

export async function GET() {
	try {
		const { user, response } = await authorizeRole(["teacher"]);

		if (response) return response;

		const [notifications] = await db.query(
			`SELECT id, title, message, is_read, created_at
       FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC`,
			[user.id],
		);

		const unreadCount = notifications.filter(
			(notification) => !notification.is_read,
		).length;

		return NextResponse.json({
			success: true,
			total_notifications: notifications.length,
			unread_count: unreadCount,
			notifications,
		});
	} catch (error) {
		console.error("Get Teacher Notifications Error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Failed to retrieve notifications.",
			},
			{ status: 500 },
		);
	}
}
// PATCH: Mark a teacher notification as read
export async function PATCH(request) {
	try {
		const { user, response } = await authorizeRole(["teacher"]);

		if (response) return response;

		const body = await request.json();
		const notificationId = Number(body.notification_id);

		if (!Number.isInteger(notificationId) || notificationId <= 0) {
			return NextResponse.json(
				{
					success: false,
					message: "A valid notification ID is required.",
				},
				{ status: 400 },
			);
		}

		const [result] = await db.query(
			`UPDATE notifications
			 SET is_read = 1
			 WHERE id = ? AND user_id = ?`,
			[notificationId, user.id],
		);

		if (result.affectedRows === 0) {
			return NextResponse.json(
				{
					success: false,
					message: "Notification not found.",
				},
				{ status: 404 },
			);
		}

		return NextResponse.json({
			success: true,
			message: "Notification marked as read.",
		});
	} catch (error) {
		console.error("Mark Teacher Notification as Read Error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Failed to mark notification as read.",
			},
			{ status: 500 },
		);
	}
}
