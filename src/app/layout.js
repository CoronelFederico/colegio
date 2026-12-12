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



import {
  Great_Vibes,
  Cormorant_Garamond,
  Cinzel,
  Plus_Jakarta_Sans,

} from "next/font/google";

const greatVibes = Great_Vibes({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-decorativa",
});

const textosElegantes = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-elegante",
});

const institucional = Cinzel({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-institucional",
});

const interfazUi = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ui",
});

export default function RootLayout({ children }) {
  return (
    <html
      lang="es"
      className={`${greatVibes.variable} ${textosElegantes.variable} ${institucional.variable} ${interfazUi.variable}`}
    >
      <body className="font-[family-name:var(--font-ui)] bg-[#061326] text-white antialiased">
        {children}
      </body>
    </html>
  );
}