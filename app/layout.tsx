import type { Metadata } from "next";
import {
  Inter,
  Plus_Jakarta_Sans,
  Lexend_Mega,
  Outfit,
} from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { MotionRoot } from "@/components/layout/MotionRoot";
import { AppShell } from "@/components/layout/Sidebar";
import { EdgeMascot } from '@/components/ui/EdgeMascot';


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

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"], variable: "--font-mono",
});

const plusJakartaFooter = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"], variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "KRBY.GO | Interactive Data Structures & Algorithms Workbench",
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
      className={`${lexendMega.variable} ${outfit.variable} ${inter.variable} ${plusJakartaSans.variable} ${plusJakartaFooter.variable}`}
    >
      <body className="bg-backdrop font-sans text-primary antialiased">
        <ThemeProvider>
          <MotionRoot>
            <AppShell>{children}</AppShell>
          <EdgeMascot />
          </MotionRoot>
        </ThemeProvider>
      </body>
    </html>
  );
}