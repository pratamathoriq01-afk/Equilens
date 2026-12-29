import type { Metadata } from "next";
import { IBM_Plex_Mono, Inter, Plus_Jakarta_Sans } from "next/font/google";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { AppShell } from "@/components/layout/AppShell";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://equilens-id.vercel.app"
  ),
  title:
    "EquiLens Enterprise — Terminal Analitik Saham BEI & Explainable Quant Score",
  description:
    "Platform analitik fundamental 841+ emiten BEI, Pro Trading Chart dengan indikator & drawing tools, Explainable Quant Score (XAI), live SSE tick, dan berita pasar real-time.",
  keywords: [
    "EquiLens",
    "Saham BEI",
    "IDX Analytics",
    "Quant Score",
    "TradingView Chart",
    "Analisis Fundamental Indonesia",
    "Screener Saham IDX",
  ],
  openGraph: {
    title: "EquiLens Enterprise — Institutional IDX Analytics Terminal",
    description:
      "Komparasi 30 indikator fundamental lintas sektor, Pro Trading Chart interaktif, Explainable Quant Score (XAI), dan berita pasar live untuk 841+ emiten BEI.",
    type: "website",
    locale: "id_ID",
    siteName: "EquiLens",
  },
  twitter: {
    card: "summary_large_image",
    title: "EquiLens Enterprise — Institutional IDX Analytics Terminal",
    description:
      "Terminal riset saham BEI: 30 indikator fundamental, Pro Trading Chart, Explainable Quant Score (XAI), & Live Market News.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${inter.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-canvas font-sans text-ink">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <AppShell>{children}</AppShell>
        </ThemeProvider>
      </body>
    </html>
  );
}
