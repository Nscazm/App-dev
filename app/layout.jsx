import localFont from "next/font/local";
import "./globals.css";

const inter = localFont({
	src: [
		{
			path: "../public/fonts/Inter/static/Inter_18pt-Regular.ttf",
			weight: "400",
			style: "normal",
		},
		{
			path: "../public/fonts/Inter/static/Inter_18pt-Bold.ttf",
			weight: "700",
			style: "normal",
		},
	],
	variable: "--font-inter",
});

export const metadata = {
	title: "RollCall",
	description:
		"A smarter way to manage classroom attendance. Easily track students, manage classes, and monitor attendance in one place.",
};

export default function RootLayout({ children }) {
	return (
		<html lang="en" className={` ${inter.variable} h-full antialiased`}>
			<body className="min-h-full flex flex-col">{children}</body>
		</html>
	);
}
