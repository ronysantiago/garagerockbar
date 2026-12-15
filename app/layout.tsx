import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Garage Rock Bar · Música en vivo", template: "%s · Garage Rock Bar" },
  description: "Cartelera de conciertos y venta de entradas de Garage Rock Bar.",
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <html lang="es"><body>{children}</body></html>;
}
