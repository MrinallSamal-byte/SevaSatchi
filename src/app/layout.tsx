import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/theme-provider";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import { AccessibilityApplier } from "@/components/accessibility-applier";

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
  applicationName: "SevaSaathi",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "SevaSaathi",
    statusBarStyle: "default",
  },
  openGraph: {
    title: "SevaSaathi — Sarkari Yojana & Scholarship Help",
    description:
      "Find government scholarships, welfare schemes and job-support schemes, and apply step-by-step. Built for low-end phones, slow networks, Hindi & English.",
    type: "website",
    siteName: "SevaSaathi",
  },
};

export const viewport: Viewport = {
  themeColor: "#d97706",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

// JSON-LD structured data for E-E-A-T / rich results.
const orgJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "SevaSaathi",
  url: "https://sevasaathi.in",
  description:
    "Find government scholarships, welfare schemes and job-support schemes in India and apply step-by-step.",
  inLanguage: ["en", "hi"],
  potentialAction: {
    "@type": "SearchAction",
    target: "https://sevasaathi.in/?q={search_term_string}",
    "query-input": "required name=search_term_string",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${notoDevanagari.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          <AccessibilityApplier />
          {children}
          <Toaster />
          <ServiceWorkerRegister />
        </ThemeProvider>
      </body>
    </html>
  );
}
