import "./globals.css";
import type { ReactNode } from "react";

export const metadata = {
  title: "Autopilot Builder",
  description: "Gestion des profils Autopilot White Glove"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <div className="bg-orb orb-a"></div>
        <div className="bg-orb orb-b"></div>
        <div className="noise"></div>
        {children}
      </body>
    </html>
  );
}
