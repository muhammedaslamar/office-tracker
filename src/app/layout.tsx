import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { connection } from "next/server";
import { Suspense } from "react";
import { MessageProvider } from "@/ui/parts/toast";
import "./globals.css";

const geist = localFont({
  src: "../ui/fonts/geist.woff2",
  variable: "--font-geist",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: { default: "Office Tracker", template: "%s - Office Tracker" },
  description: "Track punch times and the late minutes you have left this month.",
  appleWebApp: { capable: true, title: "Office Tracker", statusBarStyle: "default" },
  /* Everything here is private to the people who are logged in. */
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#f4f5f8", viewportFit: "cover" };

/**
 * The page is made for each request, not in advance. The security header allows only scripts with the
 * secret number of that request, and a page made in advance cannot know it.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={null}>
      <Document>{children}</Document>
    </Suspense>
  );
}

async function Document({ children }: { children: React.ReactNode }) {
  await connection();
  return (
    <html lang="en" className={geist.variable}>
      <body>
        <MessageProvider>{children}</MessageProvider>
      </body>
    </html>
  );
}
