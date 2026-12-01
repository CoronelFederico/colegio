// src/components/modales/TermsModal.jsx
"use client";

import { useState, useEffect } from "react";
import { obtenerTerminosYCondiciones } from "@/services/configService";

export default function TermsModal() {
  const [terminosTexto, setTerminosTexto] = useState("Cargando políticas y condiciones...");

  useEffect(() => {
    const cargarTerminos = async () => {
      const texto = await obtenerTerminosYCondiciones();
      setTerminosTexto(texto);
    };
    cargarTerminos();
  }, []);

  const cerrarModal = () => {
    const modal = document.getElementById("terms_modal");
    if (modal) modal.close();
  };

  return (
    <dialog id="terms_modal" className="modal modal-bottom sm:modal-middle">
      <div className="modal-box bg-white text-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-200 max-w-2xl w-full relative">
        
        {/* Botón de cierre */}
        <button 
          type="button" 
          onClick={cerrarModal}
          className="btn btn-sm btn-circle btn-ghost absolute right-4 top-4 text-slate-400 hover:text-slate-700"
        >
          ✕
        </button>

        <div className="space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-black text-lg text-[#1e3a8a]">
              Términos, Condiciones y Privacidad
            </h3>
            <p className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold">
              Colegio Provincial Pbro. Virgilio Carlos Ferreyra
            </p>
          </div>

          {/* Contenido dinámico traído de Firestore */}
          <div className="max-h-96 overflow-y-auto pr-2 space-y-3 text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">
            {terminosTexto}
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={cerrarModal}
              className="px-6 py-2.5 bg-[#1e3a8a] hover:bg-[#152a65] text-white font-bold text-xs rounded-xl transition-all shadow-sm cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>

      </div>

      <form method="dialog" className="modal-backdrop">
        <button>cerrar </button>
      </form>
    </dialog>
  );
}