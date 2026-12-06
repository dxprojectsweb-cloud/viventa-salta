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
  title: "Viventa | Encontrá tu lugar en Salta",
  description: "Explorá propiedades en venta y alquiler en Salta. Consultá planos, ubicación, contacto y valoraciones de la comunidad.",
  openGraph: {
    title: "Viventa | Encontrá tu lugar en Salta",
    description: "Propiedades en venta y alquiler con planos, ubicación y contacto directo.",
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
