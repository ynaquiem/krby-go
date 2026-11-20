import type { Metadata } from "next";
import {
  JetBrains_Mono,
  Plus_Jakarta_Sans,
  Space_Grotesk,
} from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { MotionRoot } from "@/components/layout/MotionRoot";
import { AppShell } from "@/components/layout/Sidebar";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "DSA.LAB | Interactive Data Structures & Algorithms Workbench",
  description:
    "Watch stacks, queues, trees, and recursion run one step at a time.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-canvas text-primary antialiased">
        <ThemeProvider>
          <MotionRoot>
            <AppShell>{children}</AppShell>
          </MotionRoot>
        </ThemeProvider>
      </body>
    </html>
  );
}