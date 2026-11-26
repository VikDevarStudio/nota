import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk, Onest, Spline_Sans_Mono } from "next/font/google";
import "./globals.css";

const familjen = Familjen_Grotesk({ variable: "--font-familjen", subsets: ["latin"] });
const onest = Onest({ variable: "--font-onest", subsets: ["latin"] });
const splineMono = Spline_Sans_Mono({ variable: "--font-spline-mono", subsets: ["latin"] });

const APP_NAME = process.env.NEXT_PUBLIC_APP === "owner" ? "Nota Resto" : "Nota";

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: "Pesan dari meja, tanpa antre.",
  applicationName: APP_NAME,
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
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
