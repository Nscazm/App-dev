"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./styles/navbar.module.css";

export default function Navbar({ role }) {
	const pathname = usePathname();

	const teacherLinks = [
		{ label: "Dashboard", href: "/teacher/dashboard" },
		{ label: "Classes", href: "/teacher/classes" },
		{ label: "Students", href: "/teacher/students" },
		{ label: "Attendance", href: "/teacher/attendance" },
		{ label: "Notifications", href: "/teacher/notification" },
	];

	const studentLinks = [
		{ label: "Dashboard", href: "/student/dashboard" },
		{ label: "Classes", href: "/student/classes" },
		{ label: "Absence", href: "/student/absence" },
		{ label: "Records", href: "/student/records" },
		{ label: "Notifications", href: "/student/notification" },
		{
			label: "Calendar",
			href: "/student/calendar",
		},
	];

	const navigationLinks = role === "teacher" ? teacherLinks : studentLinks;

	const profileRoute =
		role === "teacher" ? "/teacher/profile" : "/student/profile";

	return (
		<div className={styles.navigation}>
			<div className={styles.logo}>
				<div></div>
				<h1>
					Roll<span>Call</span>
				</h1>
			</div>

			<nav>
				{navigationLinks.map((link) => (
					<Link
						key={link.href}
						href={link.href}
						className={
							pathname === link.href
								? styles.active
								: ""
						}
					>
						{link.label}
					</Link>
				))}
			</nav>

			<div className={styles.profile}>
				<Link
					href={profileRoute}
					className={
						pathname === profileRoute
							? styles.active
							: ""
					}
				>
					Profile
				</Link>
			</div>
		</div>
	);
}
