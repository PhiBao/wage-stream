import type { Metadata } from "next";
import { Providers } from "@/lib/providers";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: "WageStream — Real-time USDC Payroll on Arc",
  description: "Stream wages to your global workforce in real-time using USDC on Arc. Powered by Circle.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">
        <Providers>
          <Navbar />
          {children}
        </Providers>
      </body>
    </html>
  );
}
