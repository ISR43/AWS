import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Reto Verde — Pequeños gestos, gran cambio",
  description:
    "Descubre retos sostenibles, comparte tus avances y suma impacto positivo cada día.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
