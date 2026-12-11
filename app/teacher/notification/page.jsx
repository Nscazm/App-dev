"use client";

import { useEffect, useState } from "react";
import styles from "./notification.module.css";

export default function TeacherNotifications() {
	const [notifications, setNotifications] = useState([]);
	const [unreadCount, setUnreadCount] = useState(0);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	const handleMarkAsRead = async (notificationId) => {
		try {
			const response = await fetch("/api/teacher/notification", {
				method: "PATCH",
				headers: {
					"Content-Type": "application/json",
				},
				credentials: "include",
				body: JSON.stringify({
					notification_id: notificationId,
				}),
			});

			const data = await response.json();

			if (!response.ok) {
				throw new Error(
					data.message || "Failed to update notification.",
				);
			}

			// Update the notification state
			setNotifications((prev) =>
				prev.map((notification) =>
					notification.id === notificationId
						? { ...notification, is_read: 1 }
						: notification,
				),
			);

			// Update unread count
			setUnreadCount((prev) => Math.max(0, prev - 1));
		} catch (error) {
			console.error("Mark Notification as Read Error:", error);
			setError(error.message);
		}
	};

	useEffect(() => {
		let ignore = false;

		async function fetchNotifications() {
			try {
				const response = await fetch(
					"/api/teacher/notification",
					{
						credentials: "include",
					},
				);

				const data = await response.json();

				if (!response.ok || !data.success) {
					throw new Error(
						data.message ||
							"Failed to retrieve notifications.",
					);
				}

				if (!ignore) {
					setNotifications(data.notifications || []);
					setUnreadCount(Number(data.unread_count || 0));
				}
			} catch (err) {
				if (!ignore) {
					setError(err.message);
				}
			} finally {
				if (!ignore) {
					setLoading(false);
				}
			}
		}

		fetchNotifications();

		return () => {
			ignore = true;
		};
	}, []);

	if (loading) {
		return (
			<div className={styles.loading}>Loading notifications...</div>
		);
	}

	return (
		<main className={styles.container}>
			<header className={styles.header}>
				<div>
					<h1>Notifications</h1>
					<p>
						Stay updated with your classes and
						attendance activities.
					</p>
				</div>

				<div className={styles.unreadCard}>
					<span>Unread Notifications</span>
					<strong>{unreadCount}</strong>
				</div>
			</header>

			{error && <div className={styles.error}>{error}</div>}

			{!error && (
				<section className={styles.notificationSection}>
					<div className={styles.sectionHeader}>
						<h2>All Notifications</h2>
						<span>
							{notifications.length} notifications
						</span>
					</div>

					{notifications.length === 0 ? (
						<div className={styles.empty}>
							<h3>No Notifications Yet</h3>
							<p>
								You are all caught up. New
								notifications will appear here.
							</p>
						</div>
					) : (
						<div className={styles.notificationList}>
							{notifications.map((notification) => (
								<article
									key={notification.id}
									className={`${styles.notificationCard} ${
										!notification.is_read
											? styles.unread
											: ""
									}`}
								>
									<div
										className={
											styles.notificationContent
										}
									>
										<div
											className={
												styles.titleRow
											}
										>
											<h3>
												{
													notification.title
												}
											</h3>

											{!notification.is_read && (
												<span
													className={
														styles.unreadBadge
													}
												>
													New
												</span>
											)}
										</div>

										<p>
											{
												notification.message
											}
										</p>

										<small>
											{new Date(
												notification.created_at,
											).toLocaleString()}
										</small>

										{!notification.is_read && (
											<button
												onClick={() =>
													handleMarkAsRead(
														notification.id,
													)
												}
												className={
													styles.markReadButton
												}
											>
												Mark as
												Read
											</button>
										)}
									</div>
								</article>
							))}
						</div>
					)}
				</section>
			)}
		</main>
	);
}
