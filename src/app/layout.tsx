import type { Metadata } from "next";
import { Atkinson_Hyperlegible, Noto_Sans_Thai } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { Toaster } from "sonner";

const atkinson = Atkinson_Hyperlegible({ 
  subsets: ["latin"], 
  weight: ["400", "700"],
  variable: "--font-atkinson"
});

const notoSansThai = Noto_Sans_Thai({ 
  subsets: ["thai"], 
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-noto-thai"
});

export const metadata: Metadata = {
  title: "MosRoom - Meeting Room Booking",
  description: "Enterprise meeting room booking system",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" suppressHydrationWarning>
      <body className={`${atkinson.variable} ${notoSansThai.variable} font-sans antialiased text-ink bg-surface min-h-screen`}>
        <Providers>
          {children}
          <Toaster position="top-center" richColors />
        </Providers>
      </body>
    </html>
  );
}
