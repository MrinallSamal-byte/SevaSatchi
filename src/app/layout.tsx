import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Noto_Sans_Devanagari, Noto_Serif } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/theme-provider";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import { AccessibilityApplier } from "@/components/accessibility-applier";
import { QueryProvider } from "@/components/query-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Institutional serif for headings (formal, government-document feel).
const notoSerif = Noto_Serif({
  variable: "--font-institutional-serif",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
});

const notoDevanagari = Noto_Sans_Devanagari({
  variable: "--font-noto-devanagari",
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "SevaSaathi Portal — Government of India | Schemes, Scholarships & Employment Assistance",
  description:
    "Official SevaSaathi Portal of the Government of India: find and apply for central government scholarships, welfare schemes and employment-support programmes. Bilingual (English / Hindi).",
  keywords: [
    "SevaSaathi",
    "Government of India",
    "Sarkari Yojana",
    "government schemes India",
    "scholarships India",
    "NMMS",
    "Post-Matric scholarship",
    "e-SHRAM",
    "PM Vishwakarma",
    "Ayushman Bharat",
    "PMKVY",
    "Mudra loan",
    "National Career Service",
    "UMANG",
    "myScheme",
  ],
  authors: [{ name: "Government of India" }],
  applicationName: "SevaSaathi Portal",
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
    title: "SevaSaathi Portal",
    statusBarStyle: "default",
  },
  openGraph: {
    title: "SevaSaathi Portal — Government of India",
    description:
      "Find and apply for central government scholarships, welfare schemes and employment-support programmes.",
    type: "website",
    siteName: "SevaSaathi Portal",
  },
};

export const viewport: Viewport = {
  themeColor: "#1c3a6b",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

// JSON-LD: WebSite + GovernmentOrganization for E-E-A-T.
const orgJsonLd = {
  "@context": "https://schema.org",
  "@type": "GovernmentOrganization",
  name: "SevaSaathi Portal, Government of India",
  alternateName: "SevaSaathi",
  url: "https://sevasaathi.gov.in",
  description:
    "Citizen-facing portal to discover and apply for central government scholarships, welfare schemes and employment-support programmes.",
  areaServed: { "@type": "Country", name: "India" },
  inLanguage: ["en", "hi"],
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
        className={`${geistSans.variable} ${geistMono.variable} ${notoSerif.variable} ${notoDevanagari.variable} antialiased bg-background text-foreground`}
      >
        {/* Skip-to-content link — keyboard accessibility (WCAG 2.4.1). */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[100] focus:border focus:border-primary focus:bg-card focus:px-3 focus:py-1.5 focus:text-sm focus:font-semibold focus:text-primary"
        >
          Skip to main content
        </a>
        <QueryProvider>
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
        </QueryProvider>
      </body>
    </html>
  );
}
