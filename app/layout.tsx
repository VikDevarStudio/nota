import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk, Onest, Spline_Sans_Mono } from "next/font/google";
import "./globals.css";

const familjen = Familjen_Grotesk({ variable: "--font-familjen", subsets: ["latin"] });
const onest = Onest({ variable: "--font-onest", subsets: ["latin"] });
const splineMono = Spline_Sans_Mono({ variable: "--font-spline-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Nota", template: "%s · Nota" },
  description: "Pesan dari meja, tanpa antre.",
  applicationName: "Nota",
  appleWebApp: { capable: true, title: "Nota", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1F3FB8",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${familjen.variable} ${onest.variable} ${splineMono.variable} antialiased`}>
      <body>
        <div className="app-frame flex flex-col">{children}</div>
      </body>
    </html>
  );
}
