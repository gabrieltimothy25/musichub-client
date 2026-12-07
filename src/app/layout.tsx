import { type Metadata } from "next";
import { Geist } from "next/font/google";

import "~/styles/globals.css";

import { StudioStoreProvider } from "~/lib/studio-store";

export const metadata: Metadata = {
  title: "MusicHub",
  description: "A shared studio for musicians who record separately.",
  icons: [{ rel: "icon", url: "/favicon.ico" }],
};

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
});

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geist.variable}`}>
      <body className="bg-neutral-950 font-sans text-neutral-100 antialiased">
        <StudioStoreProvider>{children}</StudioStoreProvider>
      </body>
    </html>
  );
}
