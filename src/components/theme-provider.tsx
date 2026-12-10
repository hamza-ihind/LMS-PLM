"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

/** Light or dark, following the device until the person picks one. Stored in localStorage. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
    </NextThemesProvider>
  );
}
