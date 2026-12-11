import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import Navbar from "@/app/components/navbar";

async function StudentAuth({ children }) {
	// Wait for an actual request before checking authentication
	await connection();

	const user = await getCurrentUser();

	if (!user) {
		redirect("/login");
	}

	if (user.role !== "student") {
		redirect("/teacher/dashboard");
	}

	return (
		<>
			<Navbar role={user.role} />
			{children}
		</>
	);
}

export default function StudentLayout({ children }) {
	return (
		<Suspense fallback={<div>Loading dashboard...</div>}>
			<StudentAuth>{children}</StudentAuth>
		</Suspense>
	);
}
