// src/components/invitaciones/SistemaInvitacionColacion.js
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

const DOC_INVITACION = doc(db, "colacion_invitaciones", "principal");
const POSICIONES_TERCIOS = ["0% 0%", "50% 0%", "100% 0%"];
const CURVA_PLIEGUE = "cubic-bezier(0.25, 0.85, 0.35, 1)";

function LluviaEstrellas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const onResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize);

    const colores = ["#ffffff", "#e0f2fe", "#bae6fd", "#cbd5e1"];

    const estrellas = Array.from({ length: 50 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.3,
      vy: Math.random() * 0.75 + 0.3,
      size: Math.random() * 2.5 + 1.2,
      alpha: Math.random() * 0.5 + 0.2,
      color: colores[Math.floor(Math.random() * colores.length)],
    }));

    const loop = () => {
      ctx.clearRect(0, 0, width, height);
      for (const s of estrellas) {
        s.x += s.vx;
        s.y += s.vy;
        if (s.y > height + 15) {
          s.y = -15;
          s.x = Math.random() * width;
        }
        ctx.save();
        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      animId = requestAnimationFrame(loop);
    };

    loop();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-40 print:hidden"
    />
  );
}

/*
  Panel de tríptico con bisagra, sombra de pliegue y ancho responsive
  para que en celular entre cómodo y en PC mantenga proporción.
*/
function PanelBisagraResponsive({
  src,
  tercioIdx = 1,
  bisagra = "center center",
  anguloY = 0,
  plegado = false,
  enPliegue = false,
}) {
  const pos = POSICIONES_TERCIOS[tercioIdx] || "50% 0%";

  const intensidadSombra = enPliegue
    ? 0.75
    : plegado
    ? 0.62
    : Math.min(0.52, 0.2 + Math.abs(anguloY) / 85);

  const sombraPliegue =
    bisagra === "left center"
      ? `linear-gradient(90deg, rgba(0,0,0,${intensidadSombra}) 0%, rgba(0,0,0,${intensidadSombra * 0.25}) 16%, rgba(0,0,0,0) 38%)`
      : bisagra === "right center"
      ? `linear-gradient(270deg, rgba(0,0,0,${intensidadSombra}) 0%, rgba(0,0,0,${intensidadSombra * 0.25}) 16%, rgba(0,0,0,0) 38%)`
      : `linear-gradient(90deg, rgba(0,0,0,${intensidadSombra * 0.45}) 0%, rgba(0,0,0,0) 15%, rgba(0,0,0,0) 85%, rgba(0,0,0,${intensidadSombra * 0.45}) 100%)`;

  return (
    <div
      className={`relative h-full shrink-0 transition-all duration-700 ${
        plegado
          ? "w-0 opacity-0 overflow-hidden pointer-events-none"
          : "w-[58vw] max-w-[220px] sm:w-[175px] md:w-[205px] opacity-100"
      }`}
      style={{
        perspective: "1800px",
        transitionTimingFunction: CURVA_PLIEGUE,
      }}
    >
      <div
        className="relative w-full h-full transition-transform duration-700"
        style={{
          transformStyle: "preserve-3d",
          transformOrigin: bisagra,
          transform: `rotateY(${anguloY}deg)`,
          transitionTimingFunction: CURVA_PLIEGUE,
        }}
      >
        <div className="relative w-full h-full overflow-hidden bg-[#07152e] shadow-[0_20px_50px_rgba(0,0,0,0.75)]">
          {src ? (
            <div
              className="w-full h-full transition-all duration-700"
              style={{
                backgroundImage: `url("${src}")`,
                backgroundSize: "300% 100%",
                backgroundPosition: pos,
                backgroundRepeat: "no-repeat",
                transitionTimingFunction: CURVA_PLIEGUE,
              }}
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-b from-[#132e5e] to-[#07152e]" />
          )}

          <div
            className="absolute inset-0 pointer-events-none transition-all duration-700"
            style={{
              background: sombraPliegue,
              transitionTimingFunction: CURVA_PLIEGUE,
            }}
          />
        </div>
      </div>
    </div>
  );
}

/*
  Posiciones navegables con Izquierda / Derecha:
  -1: Solapa izquierda / interior izquierdo
   0: Portada / centro exterior
   1: Interior desplegado
   2: Solapa derecha / exterior derecho
*/
function obtenerEstadoNavegacion(posicion, exteriorSrc, interiorSrc, enPliegue) {
  if (posicion === -1) {
    return {
      izq: {
        plegado: false,
        src: interiorSrc,
        tercio: 0,
        bisagra: "right center",
        angulo: enPliegue ? 24 : 8,
      },
      cen: {
        plegado: false,
        src: interiorSrc,
        tercio: 1,
        bisagra: "center center",
        angulo: enPliegue ? -10 : 0,
      },
      der: {
        plegado: true,
        src: interiorSrc,
        tercio: 2,
        bisagra: "left center",
        angulo: -75,
      },
    };
  }

  if (posicion === 1) {
    return {
      izq: {
        plegado: false,
        src: interiorSrc,
        tercio: 0,
        bisagra: "right center",
        angulo: enPliegue ? 14 : 0,
      },
      cen: {
        plegado: false,
        src: interiorSrc,
        tercio: 1,
        bisagra: "center center",
        angulo: enPliegue ? -6 : 0,
      },
      der: {
        plegado: false,
        src: interiorSrc,
        tercio: 2,
        bisagra: "left center",
        angulo: enPliegue ? -14 : 0,
      },
    };
  }

  if (posicion === 2) {
    return {
      izq: {
        plegado: true,
        src: exteriorSrc,
        tercio: 0,
        bisagra: "right center",
        angulo: 75,
      },
      cen: {
        plegado: true,
        src: exteriorSrc,
        tercio: 1,
        bisagra: "center center",
        angulo: 0,
      },
      der: {
        plegado: false,
        src: exteriorSrc,
        tercio: 2,
        bisagra: "left center",
        angulo: enPliegue ? -24 : -8,
      },
    };
  }

  // Posición 0: Portada central exterior
  return {
    izq: {
      plegado: true,
      src: exteriorSrc,
      tercio: 0,
      bisagra: "right center",
      angulo: 75,
    },
    cen: {
      plegado: false,
      src: exteriorSrc,
      tercio: 1,
      bisagra: "center center",
      angulo: enPliegue ? -14 : 0,
    },
    der: {
      plegado: true,
      src: exteriorSrc,
      tercio: 2,
      bisagra: "left center",
      angulo: -75,
    },
  };
}

function VisorSobreYModal({ imagenExterior = "", imagenInterior = "" }) {
  const [modalAbierto, setModalAbierto] = useState(false);
  const [posicion, setPosicion] = useState(0);
  const [enPliegue, setEnPliegue] = useState(false);
  const [zoom, setZoom] = useState(1);
  const timerRef = useRef(null);

  const moverA = useCallback((nuevaPos) => {
    const limitada = Math.max(-1, Math.min(2, nuevaPos));
    setPosicion(limitada);
    setEnPliegue(true);

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      setEnPliegue(false);
    }, 450);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const abrirModal = () => {
    setModalAbierto(true);
    setZoom(1);
    moverA(0);
  };

  const cerrarModal = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setModalAbierto(false);
    setEnPliegue(false);
    setZoom(1);
    setPosicion(0);
  };

  const exteriorSrc = imagenExterior || imagenInterior;
  const interiorSrc = imagenInterior || imagenExterior;
  const estado = obtenerEstadoNavegacion(
    posicion,
    exteriorSrc,
    interiorSrc,
    enPliegue
  );

  return (
    <div className="relative z-10 w-full flex flex-col items-center justify-center py-4 select-none">
      {/* SOBRE INICIAL CENTRADO */}
      <div
        role="button"
        tabIndex={0}
        onClick={abrirModal}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            abrirModal();
          }
        }}
        aria-label="Abrir invitación en modal"
        className="group relative w-full max-w-[420px] aspect-[500/680] rounded-xl border border-white/15 bg-gradient-to-b from-[#163366] via-[#0b1b3a] to-[#050d1e] shadow-[0_25px_75px_rgba(0,0,0,0.85)] flex flex-col items-center justify-center overflow-hidden cursor-pointer transition-transform duration-300 hover:scale-[1.015]"
      >
        <div
          className="absolute top-0 inset-x-0 h-[44%] bg-gradient-to-b from-[#1f4485] to-[#0f244d] border-b border-white/10"
          style={{ clipPath: "polygon(0 0, 50% 100%, 100% 0)" }}
        />
        <span className="relative z-10 mt-14 px-5 py-2 rounded-lg bg-[#343741] text-[#fafafa] text-xs font-medium tracking-wide border border-white/15 shadow-lg">
          Abrir Folleto
        </span>
      </div>

      {/* BARRA INFERIOR COMPACTA */}
      <div className="mt-5 inline-flex items-center gap-3 rounded-[10px] bg-[#343741] text-[#fafafa] px-4 py-2 text-xs shadow-md border border-white/10">
        <span>1 / 1</span>
        <span className="h-3.5 w-px bg-white/30" />
        <button
          type="button"
          onClick={abrirModal}
          className="hover:text-sky-300 transition cursor-pointer"
        >
          Abrir
        </button>
      </div>

      {/* MODAL RESPONSIVO PARA CELULAR Y PC */}
      {modalAbierto && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-between sm:justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-sm"
          onClick={cerrarModal}
        >
          <div
            className="relative w-full max-w-4xl h-full sm:h-auto flex flex-col items-center justify-center gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* CONTENEDOR RESPONSIVO */}
            <div
              className="w-full h-[58vh] sm:h-[72vh] max-h-[720px] flex items-stretch justify-center overflow-x-auto overflow-y-hidden px-2 transition-transform duration-300"
              style={{ transform: `scale(${zoom})` }}
            >
              <PanelBisagraResponsive
                src={estado.izq.src}
                tercioIdx={estado.izq.tercio}
                bisagra={estado.izq.bisagra}
                anguloY={estado.izq.angulo}
                plegado={estado.izq.plegado}
                enPliegue={enPliegue}
              />

              <PanelBisagraResponsive
                src={estado.cen.src}
                tercioIdx={estado.cen.tercio}
                bisagra={estado.cen.bisagra}
                anguloY={estado.cen.angulo}
                plegado={estado.cen.plegado}
                enPliegue={enPliegue}
              />

              <PanelBisagraResponsive
                src={estado.der.src}
                tercioIdx={estado.der.tercio}
                bisagra={estado.der.bisagra}
                anguloY={estado.der.angulo}
                plegado={estado.der.plegado}
                enPliegue={enPliegue}
              />
            </div>

            {/* BARRA INFERIOR CON IZQUIERDA Y DERECHA */}
            

              <button
                type="button"
                onClick={() => moverA(posicion + 1)}
                disabled={posicion >= 2}
                className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-sky-400 hover:text-slate-950 font-semibold transition disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
              >
                Derecha →
              </button>

              <span className="h-4 w-px bg-white/25 mx-0.5" />
              <div className="w-full max-w-[440px] sm:w-auto flex flex-wrap items-center justify-center gap-2 rounded-[12px] bg-[#343741] text-[#fafafa] px-3.5 py-2.5 text-xs shadow-lg border border-white/10">
              <button
                type="button"
                onClick={() => moverA(posicion - 1)}
                disabled={posicion <= -1}
                className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-sky-400 hover:text-slate-950 font-semibold transition disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
              >
                ← Izquierda
              </button>

              <button
                type="button"
                onClick={() =>
                  setZoom((z) => (z > 0.85 ? +(z - 0.1).toFixed(2) : z))
                }
                aria-label="Reducir zoom"
                className="px-2 py-1 hover:text-sky-300 transition cursor-pointer"
              >
                −
              </button>
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => (z < 1.25 ? +(z + 0.1).toFixed(2) : z))
                }
                aria-label="Ampliar zoom"
                className="px-2 py-1 hover:text-sky-300 transition cursor-pointer"
              >
                +
              </button>

              <span className="h-4 w-px bg-white/25 mx-0.5" />

              <button
                type="button"
                onClick={cerrarModal}
                className="px-2.5 py-1 rounded-lg hover:text-sky-300 transition cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const INVITACION_INICIAL = {
  institucion: "Colegio Provincial Presbítero Virgilio Carlos Ferreyra",
  titulo: "Acto de Colación",
  promocion: "Promoción 2026",
  fecha: "16 de Diciembre de 2026",
  hora: "09:00",
  lugar: "Sede Institucional",
  mensaje:
    "Tenemos el agrado de invitar a las familias a compartir la ceremonia de egresados de la Promoción 2026.",
};

export default function SistemaInvitacionColacion() {
  const [datos, setDatos] = useState(INVITACION_INICIAL);
  const [imagenExterior, setImagenExterior] = useState("");
  const [imagenInterior, setImagenInterior] = useState("");

  useEffect(() => {
    getDoc(DOC_INVITACION)
      .then((snap) => {
        if (!snap.exists()) return;
        const guardado = snap.data();
        const {
          imagenExterior: ext,
          imagenInterior: int,
          caras,
          actualizadoEn,
          ...datosGuardados
        } = guardado;

        setDatos((prev) => ({ ...prev, ...datosGuardados }));

        const extUrl =
          ext ||
          (Array.isArray(caras) ? caras[0]?.frenteUrl || caras[0]?.url : "") ||
          "";
        const intUrl =
          int ||
          (Array.isArray(caras) ? caras[1]?.frenteUrl || caras[1]?.url : "") ||
          "";

        setImagenExterior(extUrl);
        setImagenInterior(intUrl);
      })
      .catch((err) => console.error("Error cargando invitación:", err));
  }, []);

  return (
    <section
      className="relative min-h-screen w-full py-8 sm:py-10 px-3 sm:px-8 flex flex-col items-center justify-center gap-7 sm:gap-8 text-white overflow-x-hidden"
      style={{
        background:
          "radial-gradient(circle at top, #153366 0%, #081733 55%, #030917 100%)",
      }}
    >
      <LluviaEstrellas />

      <header className="relative z-10 w-full max-w-5xl space-y-1.5 border-b border-sky-200/20 pb-4 text-center sm:text-left">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] sm:tracking-[0.26em] text-sky-300">
          {datos.institucion}
        </p>
        <h1
          className="text-2xl sm:text-4xl font-semibold tracking-wide text-white"
          style={{ fontFamily: "var(--font-display), Georgia, serif" }}
        >
          {datos.titulo} • {datos.promocion}
        </h1>
        <p className="text-xs sm:text-sm text-sky-100/90">
          {datos.fecha} • {datos.hora} hs — {datos.lugar}
        </p>
        {datos.mensaje && (
          <p className="text-xs sm:text-sm text-sky-200/85 max-w-3xl pt-1">
            {datos.mensaje}
          </p>
        )}
      </header>

      <VisorSobreYModal
        imagenExterior={imagenExterior}
        imagenInterior={imagenInterior}
      />
    </section>
  );
}