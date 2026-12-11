import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import Navbar from "@/app/components/navbar";

async function TeacherAuth({ children }) {
	// Wait for an actual request before checking authentication
	await connection();

	const user = await getCurrentUser();

	if (!user) {
		redirect("/login");
	}

	if (user.role !== "teacher") {
		redirect("/student/dashboard");
	}

	return (
		<>
			<Navbar role={user.role} />
			{children}
		</>
	);
}

export default function TeacherLayout({ children }) {
	return (
		<Suspense fallback={<div>Loading dashboard...</div>}>
			<TeacherAuth>{children}</TeacherAuth>
		</Suspense>
	);
}
