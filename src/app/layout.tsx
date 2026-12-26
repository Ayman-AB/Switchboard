import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MonShop · Boutique démo",
  description: "Boutique de démonstration avec évaluation des flags Switchboard.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
