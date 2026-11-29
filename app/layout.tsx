import type { Metadata } from "next";
import {
  Inter,
  JetBrains_Mono,
  Lexend_Mega,
  Outfit,
} from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { MotionRoot } from "@/components/layout/MotionRoot";
import { AppShell } from "@/components/layout/Sidebar";
import { NetworkStatusBanner } from "@/components/ui/NetworkStatusBanner";

const lexendMega = Lexend_Mega({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-display",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-subheading",
});

const inter = Inter({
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
      className={`${lexendMega.variable} ${outfit.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-backdrop font-sans text-primary antialiased">
        <ThemeProvider>
          <MotionRoot>
            <NetworkStatusBanner />
            <AppShell>{children}</AppShell>
          </MotionRoot>
        </ThemeProvider>
      </body>
    </html>
  );
}