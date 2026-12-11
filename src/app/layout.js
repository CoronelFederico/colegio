import "./globals.css";

export const metadata = {
  title: "Portal Institucional Educativo",
  description: "Sistema de Gestión y Servicios Educativos",
  manifest: "/manifest.json",
  themeColor: "#2563eb",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "PORTAL ESCOLAR - VIRGILIO CARLOS FERREYRA",
  },
};

// src/app/layout.jsx
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={`${cormorant.variable} ${jakarta.variable}`}>
      <body className="font-sans antialiased bg-[#050d1c] text-slate-900 selection:bg-sky-200 selection:text-slate-950">
        {children}
      </body>
    </html>
  );
}