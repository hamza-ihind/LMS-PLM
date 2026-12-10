import type { Metadata } from "next";
import Link from "next/link";
import { IBM_Plex_Mono, IBM_Plex_Sans, IBM_Plex_Sans_Condensed } from "next/font/google";
import { Logo } from "@/components/brand/logo";
import { ThemeProvider } from "@/components/theme-provider";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const plexSans = IBM_Plex_Sans({ variable: "--font-plex-sans", subsets: ["latin"], weight: ["400", "500", "600"] });
const plexCondensed = IBM_Plex_Sans_Condensed({
  variable: "--font-plex-condensed",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: { default: "PLM Academy", template: "%s · PLM Academy" },
  description: "Product Lifecycle Management courses.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${plexSans.variable} ${plexCondensed.variable} ${plexMono.variable} flex min-h-screen flex-col font-sans`}>
        <ThemeProvider>
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <footer className="border-t bg-card">
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-6 text-sm text-muted-foreground sm:px-6">
            <Logo className="text-sm" />
            <Link href="/verify" className="hover:underline">
              Verify a certificate
            </Link>
          </div>
        </footer>
        </ThemeProvider>
      </body>
    </html>
  );
}
