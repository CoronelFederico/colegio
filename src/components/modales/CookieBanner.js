// src/components/modales/CookieBanner.jsx
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

export default function CookieBanner() {
  const [mostrarBanner, setMostrarBanner] = useState(false);

  useEffect(() => {
    // Revisamos si ya aceptó las cookies previamente
    const cookiesAceptadas = localStorage.getItem("cookie_aceptada");
    if (!cookiesAceptadas) {
      setMostrarBanner(true);
    }
  }, []);

  const aceptarCookies = () => {
    localStorage.setItem("cookie_aceptada", "true");
    setMostrarBanner(false);
  };

  if (!mostrarBanner) return null;

  return (
    <>
      {/* Capa de bloqueo parcial del 100% de la página (permite ver pero limita interacción de fondo) */}
      <div className="fixed inset-0 bg-slate-900/30 backdrop-blur-[2px] z-50 pointer-events-none" />

      {/* Modal / Banner fijo en la parte inferior */}
      <div className="fixed bottom-0 left-0 right-0 z-50 p-4 sm:p-6 bg-slate-950/95 text-slate-100 border-t border-slate-800 shadow-2xl backdrop-blur-md transition-all duration-500 animate-in fade-in slide-in-from-bottom-5">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          
          <div className="space-y-1 text-center sm:text-left">
            <h4 className="font-bold text-sm text-white flex items-center justify-center sm:justify-start gap-2">
              <span>🍪</span> Aviso de Cookies y Privacidad
            </h4>
            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              Utilizamos cookies propias y de terceros para garantizar el correcto funcionamiento del Portal Escolar, gestionar las sesiones por roles y mejorar la experiencia de navegación de la comunidad de Anillaco. Conoce más en nuestros{" "}
              <button 
                onClick={() => document.getElementById('terms_modal')?.showModal()}
                className="text-blue-400 underline hover:text-blue-300 transition-colors"
              >
                Términos y Privacidad
              </button>.
            </p>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-center">
            <button
              onClick={aceptarCookies}
              className="w-full sm:w-auto px-6 py-2.5 bg-[#23b3e8] hover:bg-[#1da2d3] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-cyan-500/20 cursor-pointer"
            >
              Aceptar Todo
            </button>
          </div>

        </div>
      </div>
    </>
  );
}