import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "PLM Academy", template: "%s · PLM Academy" },
  description: "Product Lifecycle Management courses.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} min-h-screen font-sans`}>
        <SiteHeader />
        <main className="mx-auto w-full max-w-5xl px-4 py-10">{children}</main>
        <footer className="border-t">
          <div className="mx-auto flex w-full max-w-5xl justify-between px-4 py-6 text-xs text-muted-foreground">
            <span>PLM Academy</span>
            <Link href="/verify" className="hover:underline">
              Verify a certificate
            </Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
