import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Providers } from "@/components/providers/Providers";
import { PieceDefs } from "@/components/pieces/ChessPiece";
import "./globals.css";

const cinzel = localFont({
  src: "../fonts/Cinzel-Variable.woff2",
  variable: "--font-cinzel",
  weight: "400 900",
  display: "swap",
});

const inter = localFont({
  src: "../fonts/Inter-Variable.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "REGNUM · Ajedrez de Leyenda",
    template: "%s · REGNUM",
  },
  description:
    "REGNUM es un ajedrez premium para el navegador: piezas de marfil y obsidiana, animaciones cinematográficas y Stockfish 19 integrado.",
  applicationName: "REGNUM",
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${cinzel.variable} ${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-coal text-ivory">
        <PieceDefs />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
