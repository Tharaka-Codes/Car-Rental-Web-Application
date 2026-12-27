import localFont from "next/font/local";
import { Toaster } from "@/components/ui/toast";
import "./globals.css";
const dosis = localFont({
  src: "../node_modules/@fontsource-variable/dosis/files/dosis-latin-wght-normal.woff2",
  weight: "200 800",
  variable: "--dosis",
  display: "swap",
});
export const metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={dosis.variable}>
      <body>
        <Toaster>{children}</Toaster>
      </body>
    </html>
  );
}
