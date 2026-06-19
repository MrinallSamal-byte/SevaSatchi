import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/theme-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const notoDevanagari = Noto_Sans_Devanagari({
  variable: "--font-noto-devanagari",
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "SevaSaathi — Sarkari Yojana, Scholarship & Job Help for India",
  description:
    "SevaSaathi helps students, workers and families discover government scholarships, welfare schemes and job-support schemes, and apply step-by-step. Works on low-end phones and slow networks. Hindi & English.",
  keywords: [
    "SevaSaathi",
    "government schemes India",
    "sarkari yojana",
    "scholarships India",
    "NMMS",
    "Post-Matric scholarship",
    "e-SHRAM",
    "PM Vishwakarma",
    "Ayushman Bharat",
    "PMKVY",
    "Mudra loan",
    "National Career Service",
  ],
  authors: [{ name: "SevaSaathi" }],
  openGraph: {
    title: "SevaSaathi — Sarkari Yojana & Scholarship Help",
    description:
      "Find government scholarships, welfare schemes and job-support schemes, and apply step-by-step. Built for low-end phones, slow networks, Hindi & English.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#d97706",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${notoDevanagari.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
