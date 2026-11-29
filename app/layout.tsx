import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  applicationName: "Viventa",
  title: "Viventa | Encontrá propiedades en Salta",
  description: "Explorá alquileres y propiedades en venta en Salta Capital. Compará avisos de distintos sitios y contactá en su fuente original.",
  openGraph: {
    title: "Viventa | Encontrá propiedades en Salta",
    description: "Una búsqueda simple de alquileres y propiedades en venta en Salta Capital.",
    locale: "es_AR",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es-AR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
