import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  applicationName: "ALTORA",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "ALTORA", statusBarStyle: "black-translucent" },
  icons: { icon: "/altora-app-icon.svg", apple: "/altora-app-icon.svg" },
  title: "ALTORA | Espacios en otra dimensión",
  description: "Descubrí propiedades en Salta con planos 2D, recorridos 3D, ubicación y contacto directo. ALTORA: espacios en otra dimensión.",
  openGraph: {
    title: "ALTORA | Espacios en otra dimensión",
    description: "Propiedades en Salta con planos 2D, recorridos 3D, ubicación y contacto directo.",
    locale: "es_AR",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es-AR"
      className={`${montserrat.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
