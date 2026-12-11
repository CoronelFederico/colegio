// src/components/invitaciones/TrifoldDosImagenes.jsx
"use client";

import { useState, useEffect } from "react";

const POSICIONES_TERCIOS = ["0% 0%", "50% 0%", "100% 0%"];
const NOMBRES_TERCIOS = ["Tercio Izquierdo", "Tercio Central", "Tercio Derecho"];

export default function TrifoldDosImagenes({
  imagenExterior = "",
  imagenInterior = "",
}) {
  const [abierto, setAbierto] = useState(true);
  const [verInterior, setVerInterior] = useState(false);
  const [autoAnimar, setAutoAnimar] = useState(false);

  useEffect(() => {
    if (!autoAnimar) return;
    let paso = 0;
    const id = setInterval(() => {
      paso = (paso + 1) % 4;
      if (paso === 0) {
        setAbierto(true);
        setVerInterior(false);
      } else if (paso === 1) {
        setAbierto(false);
      } else if (paso === 2) {
        setVerInterior(true);
      } else {
        setAbierto(true);
      }
    }, 1800);
    return () => clearInterval(id);
  }, [autoAnimar]);

  const frenteSrc = imagenExterior || imagenInterior;
  const dorsoSrc = imagenInterior || imagenExterior;

  return (
    <div className="relative z-10 w-full max-w-6xl mx-auto space-y-6 text-white select-none">
      {/* Controles de movimiento */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-200/20 bg-[#07152e]/90 px-4 py-3 shadow-lg">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAbierto((v) => !v)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-sky-500 hover:bg-sky-400 text-slate-950 transition cursor-pointer"
          >
            {abierto ? "Plegar Solapas" : "Desplegar Solapas"}
          </button>

          <button
            type="button"
            onClick={() => setVerInterior((v) => !v)}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/15 transition cursor-pointer"
          >
            {verInterior ? "Ver Cara Exterior" : "Girar a Cara Interior"}
          </button>

          <button
            type="button"
            onClick={() => setAutoAnimar((v) => !v)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              autoAnimar
                ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                : "bg-white/10 hover:bg-white/20 border-white/15 text-white"
            }`}
          >
            {autoAnimar ? "Detener Movimiento" : "Animar Automático"}
          </button>
        </div>

        <span className="text-xs font-semibold text-sky-200">
          {verInterior ? "Cara Interior (2)" : "Cara Exterior (1)"} •{" "}
          {abierto ? "Desplegado" : "Plegado"}
        </span>
      </div>

      {/* Escenario 3D con bisagra de plegado y giro frente/dorso por tercio */}
      <div className="w-full py-2" style={{ perspective: "1800px" }}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-1.5 items-center">
          {POSICIONES_TERCIOS.map((pos, idx) => {
            const esIzquierda = idx === 0;
            const esDerecha = idx === 2;

            let originClass = "origin-center";
            let foldTransform = "rotateY(0deg)";

            if (esIzquierda) {
              originClass = "md:origin-right";
              foldTransform = abierto ? "rotateY(0deg)" : "rotateY(-115deg)";
            } else if (esDerecha) {
              originClass = "md:origin-left";
              foldTransform = abierto ? "rotateY(0deg)" : "rotateY(115deg)";
            }

            const flipTransform = verInterior
              ? "rotateY(180deg)"
              : "rotateY(0deg)";

            return (
              <div
                key={idx}
                className={`transition-transform duration-700 ease-out ${originClass}`}
                style={{
                  transformStyle: "preserve-3d",
                  transform: foldTransform,
                }}
              >
                <div
                  onClick={() => setVerInterior((v) => !v)}
                  title="Clic para girar entre cara exterior e interior"
                  className="relative aspect-[9/16] w-full max-w-sm mx-auto cursor-pointer transition-transform duration-700 ease-out rounded-3xl"
                  style={{
                    transformStyle: "preserve-3d",
                    transform: flipTransform,
                  }}
                >
                  {/* CARA EXTERIOR (IMAGEN 1) */}
                  <div
                    className="absolute inset-0 rounded-3xl overflow-hidden border border-slate-300/35 bg-[#07152e] shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
                    style={{ backfaceVisibility: "hidden" }}
                  >
                    {frenteSrc ? (
                      <div
                        className="w-full h-full transition-all duration-500"
                        style={{
                          backgroundImage: `url("${frenteSrc}")`,
                          backgroundSize: "300% 100%",
                          backgroundPosition: pos,
                          backgroundRepeat: "no-repeat",
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center bg-gradient-to-b from-[#0f2952] via-[#091b3a] to-[#040d21]">
                        <span className="text-xs font-bold uppercase tracking-wider text-sky-200">
                          {NOMBRES_TERCIOS[idx]}
                        </span>
                        <span className="text-[11px] text-sky-300/70 mt-1">
                          Cargá Imagen 1 (Exterior) o Imagen 2 (Interior)
                        </span>
                      </div>
                    )}
                  </div>

                  {/* CARA INTERIOR (IMAGEN 2) */}
                  <div
                    className="absolute inset-0 rounded-3xl overflow-hidden border border-sky-300/40 bg-[#040d21] shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
                    style={{
                      backfaceVisibility: "hidden",
                      transform: "rotateY(180deg)",
                    }}
                  >
                    {dorsoSrc ? (
                      <div
                        className="w-full h-full transition-all duration-500"
                        style={{
                          backgroundImage: `url("${dorsoSrc}")`,
                          backgroundSize: "300% 100%",
                          backgroundPosition: pos,
                          backgroundRepeat: "no-repeat",
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center bg-gradient-to-b from-[#091b3a] to-[#030917]">
                        <span className="text-xs font-bold uppercase tracking-wider text-sky-300">
                          {NOMBRES_TERCIOS[idx]} — Interior
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}