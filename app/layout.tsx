import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sunbeam World School Live · AI Learning Platform",
  description:
    "Class 8 Maths & Science — adaptive quizzes, progress tracking and an AI doubt tutor. Sunbeam World School Live.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
