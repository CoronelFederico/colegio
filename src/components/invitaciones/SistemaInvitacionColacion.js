// src/components/invitaciones/SistemaInvitacionColacion.js
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import Image from "next/image";
import { createPortal } from "react-dom";

const DOC_INVITACION = doc(db, "colacion_invitaciones", "principal");
const POSICIONES_TERCIOS = ["0% 0%", "50% 0%", "100% 0%"];
const CURVA_BISAGRA = "cubic-bezier(0.22, 1, 0.36, 1)";
const TOTAL_PASOS = 7;

/* ============================================================================
   SECCIÓN 0: EFECTO AMBIENTAL DE ESTRELLAS
============================================================================ */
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

/* ============================================================================
   SECCIÓN 1: ENCABEZADO Y TÍTULO PRINCIPAL
============================================================================ */
function EncabezadoColacion({
  datos,
  radioEnVivo = false,
  onAbrirHistoria,
  onAbrirRadio,
  onAbrirLogin,
}) {
  const abrirModal = (id, callback) => {
    if (typeof callback === "function") {
      callback();
      return;
    }
    const el = document.getElementById(id);
    if (el && typeof el.showModal === "function") {
      el.showModal();
    }
  };

  return (
    <div className="relative z-10 w-full max-w-6xl space-y-5">
      <header className="navbar bg-white border border-slate-200 rounded-xl px-4 lg:px-8 sticky top-0 z-30 shadow-xs w-full">
        <div className="navbar-start">
          <div className="dropdown">
            <div
              tabIndex={0}
              role="button"
              className="btn btn-ghost lg:hidden text-slate-800"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M4 6h16M4 12h8m-8 6h16"
                />
              </svg>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 relative flex items-center justify-center shrink-0">
              <img
                src={datos?.escudoUrl || "/logo.png"}
                alt="Logo Colegio"
                className="w-10 h-10 object-contain"
              />
            </div>
            <div className="hidden sm:flex flex-col">
              <span className="font-bold text-xs text-blue-900 tracking-wide uppercase">
                COLEGIO PROVINCIAL Presbítero Virgilio Carlos Ferreyra
              </span>
              <span className="text-[10px] text-slate-500 font-semibold">
                {datos?.localidad || "Virgilio Carlos Ferreyra • Anillaco"}
              </span>
            </div>
          </div>
        </div>

      </header>

      <div className="text-center space-y-1.5 px-2">
        <h1
          className="text-3xl sm:text-5xl font-bold italic text-[#0b2a66] drop-shadow-[0_2px_10px_rgba(255,255,255,0.95)]"
          style={{ fontFamily: "var(--font-display), Georgia, serif" }}
        >
          {datos.titulo} • {datos.promocion}
        </h1>
        <div className="flex items-center justify-center gap-3 text-xs sm:text-sm font-semibold text-[#0e3275]">
          <span className="hidden sm:inline-block h-px w-20 bg-[#0e3275]/45" />
          <span>
            {datos.mensaje ||
              "Una trayectoria de compromiso, educación y sueños compartidos"}
          </span>
          <span className="hidden sm:inline-block h-px w-20 bg-[#0e3275]/45" />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   SECCIÓN 2: LÓGICA INTERNA DE LA TARJETA (NO MODIFICAR)
============================================================================ */
function CaraFisicaHoja({
  src,
  tercioIdx = 1,
  bisagra = "left center",
  sombra = 0.4,
}) {
  const pos = POSICIONES_TERCIOS[tercioIdx] || "50% 0%";

  const gradienteBisagra =
    bisagra === "left center"
      ? `linear-gradient(90deg, rgba(0,0,0,${sombra}) 0%, rgba(0,0,0,${sombra * 0.3}) 14%, rgba(0,0,0,0) 36%)`
      : bisagra === "right center"
      ? `linear-gradient(270deg, rgba(0,0,0,${sombra}) 0%, rgba(0,0,0,${sombra * 0.3}) 14%, rgba(0,0,0,0) 36%)`
      : `linear-gradient(90deg, rgba(0,0,0,${sombra * 0.55}) 0%, rgba(0,0,0,0) 14%, rgba(0,0,0,0) 86%, rgba(0,0,0,${sombra * 0.55}) 100%)`;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#07152e]">
      {src ? (
        <div
          className="w-full h-full"
          style={{
            backgroundImage: `url("${src}")`,
            backgroundSize: "300% 100%",
            backgroundPosition: pos,
            backgroundRepeat: "no-repeat",
          }}
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-b from-[#132e5e] to-[#07152e]" />
      )}

      <div
        className="absolute inset-0 pointer-events-none transition-all duration-700"
        style={{
          background: gradienteBisagra,
          transitionTimingFunction: CURVA_BISAGRA,
        }}
      />

      <div
        className={`absolute inset-y-0 w-px pointer-events-none bg-white/20 ${
          bisagra === "left center" ? "left-0" : "right-0"
        }`}
      />
    </div>
  );
}

function HojaBisagraReal({
  visible = true,
  cantidadVisibles = 3,
  bisagra = "left center",
  anguloY = 0,
  frenteSrc = "",
  frenteTercio = 2,
  dorsoSrc = "",
  dorsoTercio = 0,
  enPliegue = false,
}) {
  const sombra = enPliegue
    ? 0.78
    : Math.min(0.65, 0.24 + Math.abs(anguloY) / 80);

  const anchoMovil =
    cantidadVisibles === 1 ? "w-[76vw] max-w-[310px]" : "w-[31vw] max-w-[165px]";

  return (
    <div
      className={`relative h-full shrink-0 transition-all duration-700 ${
        visible
          ? `${anchoMovil} sm:w-[235px] sm:max-w-[275px] md:w-[275px] opacity-100`
          : "w-0 opacity-0 overflow-hidden pointer-events-none"
      }`}
      style={{
        perspective: "2200px",
        transitionTimingFunction: CURVA_BISAGRA,
      }}
    >
      <div
        className="relative w-full h-full transition-transform duration-700 shadow-[0_24px_65px_rgba(0,0,0,0.82)]"
        style={{
          transformStyle: "preserve-3d",
          transformOrigin: bisagra,
          transform: `rotateY(${anguloY}deg)`,
          transitionTimingFunction: CURVA_BISAGRA,
        }}
      >
        <div
          className="absolute inset-0"
          style={{ backfaceVisibility: "hidden" }}
        >
          <CaraFisicaHoja
            src={frenteSrc}
            tercioIdx={frenteTercio}
            bisagra={bisagra}
            sombra={sombra}
          />
        </div>

        <div
          className="absolute inset-0"
          style={{
            backfaceVisibility: "hidden",
            transform: "rotateY(180deg)",
          }}
        >
          <CaraFisicaHoja
            src={dorsoSrc}
            tercioIdx={dorsoTercio}
            bisagra={bisagra}
            sombra={sombra}
          />
        </div>
      </div>
    </div>
  );
}

function obtenerHojasPorPaso(paso, exteriorSrc, interiorSrc, enPliegue) {
  const sweep = enPliegue ? 1 : 0;

  switch (paso) {
    case 1:
      return {
        descripcion:
          "1. Apertura hacia afuera con hoja derecha (2) → Interior Izquierda (0) / Exterior Izquierda (0)",
        hojas: [
          {
            id: "hoja-izq",
            visible: true,
            bisagra: "right center",
            anguloY: sweep ? 14 : 0,
            frenteSrc: interiorSrc,
            frenteTercio: 0,
            dorsoSrc: exteriorSrc,
            dorsoTercio: 2,
          },
          {
            id: "hoja-cen",
            visible: false,
            bisagra: "center center",
            anguloY: 0,
            frenteSrc: exteriorSrc,
            frenteTercio: 1,
            dorsoSrc: interiorSrc,
            dorsoTercio: 1,
          },
          {
            id: "hoja-der",
            visible: true,
            bisagra: "left center",
            anguloY: sweep ? -115 : 0,
            frenteSrc: exteriorSrc,
            frenteTercio: 2,
            dorsoSrc: interiorSrc,
            dorsoTercio: 0,
          },
        ],
      };

    case 2:
      return {
        descripcion:
          "2. Abriendo Exterior Izquierda (0) hacia afuera (derecha) con Interior Derecha (2)",
        hojas: [
          {
            id: "hoja-izq",
            visible: true,
            bisagra: "right center",
            anguloY: sweep ? 14 : 0,
            frenteSrc: interiorSrc,
            frenteTercio: 0,
            dorsoSrc: exteriorSrc,
            dorsoTercio: 0,
          },
          {
            id: "hoja-cen",
            visible: false,
            bisagra: "center center",
            anguloY: 0,
            frenteSrc: exteriorSrc,
            frenteTercio: 1,
            dorsoSrc: interiorSrc,
            dorsoTercio: 1,
          },
          {
            id: "hoja-der",
            visible: true,
            bisagra: "center center",
            anguloY: sweep ? 38 : 0,
            frenteSrc: interiorSrc,
            frenteTercio: 2,
            dorsoSrc: exteriorSrc,
            dorsoTercio: 0,
          },
        ],
      };

    case 3:
      return {
        descripcion:
          "3. Interior Izquierda (0) — Interior Centro (1) — Interior Derecha (2)",
        hojas: [
          {
            id: "hoja-izq",
            visible: true,
            bisagra: "right center",
            anguloY: sweep ? 14 : 0,
            frenteSrc: interiorSrc,
            frenteTercio: 0,
            dorsoSrc: exteriorSrc,
            dorsoTercio: 0,
          },
          {
            id: "hoja-cen",
            visible: true,
            bisagra: "center center",
            anguloY: sweep ? -6 : 0,
            frenteSrc: interiorSrc,
            frenteTercio: 1,
            dorsoSrc: exteriorSrc,
            dorsoTercio: 1,
          },
          {
            id: "hoja-der",
            visible: true,
            bisagra: "left center",
            anguloY: sweep ? -14 : 0,
            frenteSrc: interiorSrc,
            frenteTercio: 2,
            dorsoSrc: exteriorSrc,
            dorsoTercio: 2,
          },
        ],
      };

    case 4:
      return {
        descripcion: "4. Girando hacia la parte exterior",
        hojas: [
          {
            id: "hoja-izq",
            visible: true,
            bisagra: "right center",
            anguloY: sweep ? 145 : 180,
            frenteSrc: interiorSrc,
            frenteTercio: 0,
            dorsoSrc: exteriorSrc,
            dorsoTercio: 0,
          },
          {
            id: "hoja-cen",
            visible: true,
            bisagra: "center center",
            anguloY: sweep ? 155 : 180,
            frenteSrc: interiorSrc,
            frenteTercio: 1,
            dorsoSrc: exteriorSrc,
            dorsoTercio: 1,
          },
          {
            id: "hoja-der",
            visible: true,
            bisagra: "left center",
            anguloY: sweep ? -145 : -180,
            frenteSrc: interiorSrc,
            frenteTercio: 2,
            dorsoSrc: exteriorSrc,
            dorsoTercio: 2,
          },
        ],
      };

    case 5:
      return {
        descripcion:
          "5. Exterior Izquierda (0) — Exterior Centro (1) — Exterior Derecha (2)",
        hojas: [
          {
            id: "hoja-izq",
            visible: true,
            bisagra: "right center",
            anguloY: sweep ? 12 : 0,
            frenteSrc: exteriorSrc,
            frenteTercio: 0,
            dorsoSrc: interiorSrc,
            dorsoTercio: 0,
          },
          {
            id: "hoja-cen",
            visible: true,
            bisagra: "center center",
            anguloY: sweep ? -6 : 0,
            frenteSrc: exteriorSrc,
            frenteTercio: 1,
            dorsoSrc: interiorSrc,
            dorsoTercio: 1,
          },
          {
            id: "hoja-der",
            visible: true,
            bisagra: "left center",
            anguloY: sweep ? -12 : 0,
            frenteSrc: exteriorSrc,
            frenteTercio: 2,
            dorsoSrc: interiorSrc,
            dorsoTercio: 2,
          },
        ],
      };

    case 6:
      return {
        descripcion:
          "6. Cierra hacia adentro Exterior Izquierda (0) → Exterior Centro (1) y Exterior Derecha (2)",
        hojas: [
          {
            id: "hoja-izq",
            visible: false,
            bisagra: "right center",
            anguloY: 115,
            frenteSrc: exteriorSrc,
            frenteTercio: 0,
            dorsoSrc: interiorSrc,
            dorsoTercio: 0,
          },
          {
            id: "hoja-cen",
            visible: true,
            bisagra: "center center",
            anguloY: sweep ? -8 : 0,
            frenteSrc: exteriorSrc,
            frenteTercio: 1,
            dorsoSrc: interiorSrc,
            dorsoTercio: 1,
          },
          {
            id: "hoja-der",
            visible: true,
            bisagra: "left center",
            anguloY: sweep ? -14 : 0,
            frenteSrc: exteriorSrc,
            frenteTercio: 2,
            dorsoSrc: interiorSrc,
            dorsoTercio: 2,
          },
        ],
      };

    case 7:
    default:
      return {
        descripcion:
          "7. Cierra hacia adentro Exterior Derecha (2) → Exterior Centro (1)",
        hojas: [
          {
            id: "hoja-izq",
            visible: false,
            bisagra: "right center",
            anguloY: 115,
            frenteSrc: exteriorSrc,
            frenteTercio: 0,
            dorsoSrc: interiorSrc,
            dorsoTercio: 0,
          },
          {
            id: "hoja-cen",
            visible: true,
            bisagra: "center center",
            anguloY: sweep ? 12 : 0,
            frenteSrc: exteriorSrc,
            frenteTercio: 1,
            dorsoSrc: interiorSrc,
            dorsoTercio: 1,
          },
          {
            id: "hoja-der",
            visible: false,
            bisagra: "left center",
            anguloY: -115,
            frenteSrc: exteriorSrc,
            frenteTercio: 2,
            dorsoSrc: interiorSrc,
            dorsoTercio: 2,
          },
        ],
      };
  }
}

/* ============================================================================
   SECCIÓN 3: SOBRE HORIZONTAL ESTILO REFERENCIA + APERTURA DIRECTA AL MODAL
============================================================================ */
function SeccionSobreYModal({
  imagenExterior = "",
  imagenInterior = "",
  promocion = "Promoción 2026",
}) {
  const [sobreAbriendo, setSobreAbriendo] = useState(false);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [paso, setPaso] = useState(1);
  const [enPliegue, setEnPliegue] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [offsetY, setOffsetY] = useState(0);
  const timerRef = useRef(null);
  const abrirTimerRef = useRef(null);

  const irAPaso = useCallback((nuevoPaso) => {
    const limitado = Math.max(1, Math.min(TOTAL_PASOS, nuevoPaso));
    setPaso(limitado);
    setZoom(1);
    setOffsetY(0);
    setEnPliegue(true);

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setEnPliegue(false);
    }, limitado === 1 ? 650 : 450);
  }, []);

  const aumentarZoom = () => {
    setZoom((z) => {
      const siguiente = z < 1.35 ? +(z + 0.1).toFixed(2) : z;
      if (siguiente > 1) {
        setOffsetY((y) => Math.min(36, y + 12));
      }
      return siguiente;
    });
  };

  const reducirZoom = () => {
    setZoom((z) => {
      const siguiente = z > 0.85 ? +(z - 0.1).toFixed(2) : z;
      if (siguiente <= 1) {
        setOffsetY(0);
      } else {
        setOffsetY((y) => Math.max(0, y - 12));
      }
      return siguiente;
    });
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (abrirTimerRef.current) clearTimeout(abrirTimerRef.current);
    };
  }, []);

  const abrirFolleto = () => {
    if (sobreAbriendo || modalAbierto) return;
    setSobreAbriendo(true);

    if (abrirTimerRef.current) clearTimeout(abrirTimerRef.current);
    abrirTimerRef.current = setTimeout(() => {
      setSobreAbriendo(false);
      setModalAbierto(true);
      setZoom(1);
      setOffsetY(0);
      irAPaso(1);
    }, 550);
  };

  const cerrarModal = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (abrirTimerRef.current) clearTimeout(abrirTimerRef.current);
    setModalAbierto(false);
    setSobreAbriendo(false);
    setEnPliegue(false);
    setZoom(1);
    setOffsetY(0);
    setPaso(1);
  };

  const exteriorSrc = imagenExterior || imagenInterior;
  const interiorSrc = imagenInterior || imagenExterior;
  const { descripcion, hojas } = obtenerHojasPorPaso(
    paso,
    exteriorSrc,
    interiorSrc,
    enPliegue
  );

  const cantidadVisibles = hojas.filter((h) => h.visible).length;

  return (
    <div
      id="sobre-invitacion"
      className="relative z-10 w-full flex flex-col items-center justify-center py-2 select-none"
    >
      {!modalAbierto && (
        <>
          <div className="relative w-full max-w-[440px] flex flex-col items-center">
            <div
              role="button"
              tabIndex={0}
              onClick={abrirFolleto}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  abrirFolleto();
                }
              }}
              aria-label="Abrir invitación"
              style={{ perspective: "1400px" }}
              className="group relative w-full aspect-[4/2.8] rounded-[4px] bg-gradient-to-b from-[#729dd0] via-[#648ec0] to-[#557dad] shadow-[0_14px_28px_rgba(15,40,85,0.25)] border border-[#88afe0]/70 flex items-center justify-center overflow-visible cursor-pointer transition-transform duration-300 hover:scale-[1.015]"
            >
              {/* TARJETA QUE SALE HACIA ARRIBA AL ABRIRSE */}
              <div
                className={`absolute inset-x-4 top-2 h-[76%] rounded-[3px] bg-white border border-slate-200 shadow-md flex flex-col items-center justify-center px-3 text-center transition-all duration-500 ${
                  sobreAbriendo
                    ? "-translate-y-14 opacity-100 z-20"
                    : "translate-y-2 opacity-0 pointer-events-none z-0"
                }`}
              >
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#163873]">
                  {promocion}
                </span>
                <span className="text-[10px] text-slate-500 mt-0.5">
                  Abriendo invitación...
                </span>
              </div>

              {/* CUERPO DEL SOBRE AZUL */}
              <div className="relative z-10 w-full h-full rounded-[4px] overflow-hidden bg-gradient-to-b from-[#6c96c9] via-[#618ac0] to-[#547aad]">
                {/* SOMBRA PROYECTADA DE LA SOLAPA */}
                <div
                  style={{ clipPath: "polygon(0 0, 50% 58%, 100% 0)" }}
                  className="absolute inset-0 bg-black/15 translate-y-[2px]"
                />

                {/* SOLAPA SUPERIOR TRIANGULAR QUE SE ABRE */}
                <div
                  style={{
                    clipPath: "polygon(0 0, 100% 0, 52% 54%, 50% 56%, 48% 54%)",
                    transformOrigin: "top center",
                    transform: sobreAbriendo
                      ? "rotateX(165deg)"
                      : "rotateX(0deg)",
                  }}
                  className="absolute inset-x-0 top-0 h-full bg-gradient-to-b from-[#78a3d6] via-[#6a94c8] to-[#5d86b9] transition-transform duration-500"
                />
              </div>
            </div>

            {/* SOPORTE CLARO INFERIOR */}
            <div className="w-[54%] h-2.5 -mt-0.5 rounded-b-xl bg-gradient-to-b from-[#f8fafc] to-[#cbd5e1] shadow-md border-x border-b border-slate-300/80" />
          </div>

          {/* BOTÓN "Abrir invitación" */}
          <button
            type="button"
            onClick={abrirFolleto}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-[#2563eb] to-[#133880] hover:from-[#3b82f6] hover:to-[#18459c] text-white px-5 py-2 text-xs sm:text-sm font-semibold shadow-md border border-white/60 transition cursor-pointer"
          >
            <span>
              {sobreAbriendo ? "Abriendo invitación..." : "Abrir invitación"}
            </span>
          </button>
        </>
      )}

      {/* MODAL DE LA TARJETA */}
{modalAbierto &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex flex-col items-center justify-between sm:justify-center p-2 sm:p-6 bg-black/90 backdrop-blur-md text-white"
            onClick={cerrarModal}
          >
            <div
              className="relative w-full max-w-6xl h-full sm:h-auto flex flex-col items-center justify-center gap-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="rounded-lg bg-[#1e222b]/95 border border-white/15 px-3 py-1.5 text-[11px] text-sky-200 text-center">
                {descripcion}
              </div>

              <div
                className="relative z-10 w-full max-w-[96vw] sm:max-w-5xl aspect-[420/297] max-h-[54vh] sm:max-h-[68vh] flex items-stretch justify-center overflow-x-auto overflow-y-hidden px-1 sm:px-2 transition-transform duration-300"
                style={{
                  transform: `translateY(${offsetY}px) scale(${zoom})`,
                }}
              >
                {hojas.map((h) => (
                  <HojaBisagraReal
                    key={h.id}
                    visible={h.visible}
                    cantidadVisibles={cantidadVisibles}
                    bisagra={h.bisagra}
                    anguloY={h.anguloY}
                    frenteSrc={h.frenteSrc}
                    frenteTercio={h.frenteTercio}
                    dorsoSrc={h.dorsoSrc}
                    dorsoTercio={h.dorsoTercio}
                    enPliegue={enPliegue}
                  />
                ))}
              </div>

              <div className="relative z-20 w-full max-w-[520px] sm:w-auto flex flex-wrap items-center justify-center gap-2 rounded-[12px] bg-[#343741] text-[#fafafa] px-3.5 py-2.5 text-xs shadow-lg border border-white/10">
                <span className="px-1.5 font-semibold text-sky-300">
                  {paso} / {TOTAL_PASOS}
                </span>

                <button
                  type="button"
                  onClick={() => irAPaso(paso - 1)}
                  disabled={paso <= 1}
                  className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-sky-400 hover:text-slate-950 font-semibold transition disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
                >
                  ← Izquierda
                </button>

                <button
                  type="button"
                  onClick={() => irAPaso(paso + 1)}
                  disabled={paso >= TOTAL_PASOS}
                  className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-sky-400 hover:text-slate-950 font-semibold transition disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
                >
                  Derecha →
                </button>

                <span className="h-4 w-px bg-white/25 mx-0.5" />

                <button
                  type="button"
                  onClick={reducirZoom}
                  aria-label="Reducir zoom"
                  className="px-2 py-1 hover:text-sky-300 transition cursor-pointer"
                >
                  −
                </button>
                <button
                  type="button"
                  onClick={aumentarZoom}
                  aria-label="Ampliar zoom y mover hacia abajo"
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
          </div>,
          document.body
        )}
    </div>
  );
}



function SeccionSobreBlancoYModal({
  imagenExterior = "",
  imagenInterior = "",
  promocion = "Promoción 2026",
}) {
  const [sobreAbriendo, setSobreAbriendo] = useState(false);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [paso, setPaso] = useState(1);
  const [enPliegue, setEnPliegue] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [offsetY, setOffsetY] = useState(0);
  const timerRef = useRef(null);
  const abrirTimerRef = useRef(null);

  const irAPaso = useCallback((nuevoPaso) => {
    const limitado = Math.max(1, Math.min(TOTAL_PASOS, nuevoPaso));
    setPaso(limitado);
    setZoom(1);
    setOffsetY(0);
    setEnPliegue(true);

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setEnPliegue(false);
    }, limitado === 1 ? 650 : 450);
  }, []);

  const aumentarZoom = () => {
    setZoom((z) => {
      const siguiente = z < 1.35 ? +(z + 0.1).toFixed(2) : z;
      if (siguiente > 1) {
        setOffsetY((y) => Math.min(36, y + 12));
      }
      return siguiente;
    });
  };

  const reducirZoom = () => {
    setZoom((z) => {
      const siguiente = z > 0.85 ? +(z - 0.1).toFixed(2) : z;
      if (siguiente <= 1) {
        setOffsetY(0);
      } else {
        setOffsetY((y) => Math.max(0, y - 12));
      }
      return siguiente;
    });
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (abrirTimerRef.current) clearTimeout(abrirTimerRef.current);
    };
  }, []);

  const abrirFolleto = () => {
    if (sobreAbriendo) return;
    setSobreAbriendo(true);

    if (abrirTimerRef.current) clearTimeout(abrirTimerRef.current);
    abrirTimerRef.current = setTimeout(() => {
      setSobreAbriendo(false);
      setModalAbierto(true);
      setZoom(1);
      setOffsetY(0);
      irAPaso(1);
    }, 520);
  };

  const cerrarModal = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setModalAbierto(false);
    setSobreAbriendo(false);
    setEnPliegue(false);
    setZoom(1);
    setOffsetY(0);
    setPaso(1);
  };

  const exteriorSrc = imagenExterior || imagenInterior;
  const interiorSrc = imagenInterior || imagenExterior;
  const { descripcion, hojas } = obtenerHojasPorPaso(
    paso,
    exteriorSrc,
    interiorSrc,
    enPliegue
  );

  const cantidadVisibles = hojas.filter((h) => h.visible).length;

  return (
    <div
      id="sobre-invitacion"
      className="relative z-10 w-full flex flex-col items-center justify-center py-1 select-none"
    >
      {/* SOBRE BLANCO ANIMADO */}
      <div
        role="button"
        tabIndex={0}
        onClick={abrirFolleto}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            abrirFolleto();
          }
        }}
        aria-label="Abrir invitación"
        style={{ perspective: "1400px" }}
        className="group relative w-full max-w-[370px] aspect-[500/600] rounded-2xl border-2 border-white bg-gradient-to-b from-white via-[#f8fafc] to-[#e2e8f0] shadow-[0_20px_55px_rgba(12,45,107,0.3)] flex flex-col items-center justify-center overflow-hidden cursor-pointer transition-transform duration-300 hover:scale-[1.015]"
      >
        {/* TARJETA INTERIOR QUE SUBE AL ABRIRSE EL SOBRE */}
        <div
          className={`absolute inset-x-5 top-7 bottom-7 rounded-xl bg-gradient-to-b from-[#173c7a] to-[#0c234d] border border-sky-200/50 shadow-lg flex flex-col items-center justify-start pt-5 px-4 text-center transition-all duration-500 ${
            sobreAbriendo
              ? "-translate-y-12 opacity-100"
              : "translate-y-5 opacity-80 group-hover:-translate-y-2.5 group-hover:opacity-100"
          }`}
        >
          <span className="text-[10px] uppercase tracking-[0.2em] text-sky-200 font-semibold">
            {promocion}
          </span>
        </div>

        {/* SOLAPA SUPERIOR BLANCA */}
        <div
          style={{
            clipPath: "polygon(0 0, 50% 100%, 100% 0)",
            transformOrigin: "top center",
            transform: sobreAbriendo ? "rotateX(165deg)" : "rotateX(0deg)",
          }}
          className="absolute top-0 inset-x-0 h-[44%] bg-gradient-to-b from-white to-[#eef2f7] border-b border-slate-300/80 shadow-md transition-transform duration-500 group-hover:rotate-x-12"
        />

        {/* FRENTE INFERIOR BLANCO */}
        <div
          style={{ clipPath: "polygon(0 100%, 50% 38%, 100% 100%)" }}
          className="absolute inset-0 bg-gradient-to-t from-[#dce5f2] via-[#f8fafc] to-white border-t border-slate-200"
        />
      </div>

      {/* BOTÓN "Abrir invitación" */}
      <button
        type="button"
        onClick={abrirFolleto}
        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-[#2563eb] to-[#133880] hover:from-[#3b82f6] hover:to-[#18459c] text-white px-5 py-2 text-xs sm:text-sm font-semibold shadow-md border border-white/60 transition cursor-pointer"
      >
        <span>{sobreAbriendo ? "Abriendo invitación..." : "Abrir invitación"}</span>
      </button>

      {/* MODAL RESPONSIVO PARA CELULAR Y ESCRITORIO */}
      {modalAbierto && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-between sm:justify-center p-2 sm:p-6 bg-black/85 backdrop-blur-sm text-white"
          onClick={cerrarModal}
        >
          <div
            className="relative w-full max-w-6xl h-full sm:h-auto flex flex-col items-center justify-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            {/* NOMBRE DEL PASO ACTUAL */}
            <div className="rounded-lg bg-[#1e222b]/95 border border-white/15 px-3 py-1.5 text-[11px] text-sky-200 text-center">
              {descripcion}
            </div>

            {/* LÁMINA CON BISAGRAS 3D (FORMATO A3 HORIZONTAL: 420x297 mm) */}
            <div
              className="relative z-10 w-full max-w-[96vw] sm:max-w-5xl aspect-[420/297] max-h-[54vh] sm:max-h-[68vh] flex items-stretch justify-center overflow-x-auto overflow-y-hidden px-1 sm:px-2 transition-transform duration-300"
              style={{
                transform: `translateY(${offsetY}px) scale(${zoom})`,
              }}
            >
              {hojas.map((h) => (
                <HojaBisagraReal
                  key={h.id}
                  visible={h.visible}
                  cantidadVisibles={cantidadVisibles}
                  bisagra={h.bisagra}
                  anguloY={h.anguloY}
                  frenteSrc={h.frenteSrc}
                  frenteTercio={h.frenteTercio}
                  dorsoSrc={h.dorsoSrc}
                  dorsoTercio={h.dorsoTercio}
                  enPliegue={enPliegue}
                />
              ))}
            </div>

            {/* BARRA INFERIOR: IZQUIERDA, DERECHA, ZOOM Y CERRAR */}
            <div className="relative z-20 w-full max-w-[520px] sm:w-auto flex flex-wrap items-center justify-center gap-2 rounded-[12px] bg-[#343741] text-[#fafafa] px-3.5 py-2.5 text-xs shadow-lg border border-white/10">
              <span className="px-1.5 font-semibold text-sky-300">
                {paso} / {TOTAL_PASOS}
              </span>

              <button
                type="button"
                onClick={() => irAPaso(paso - 1)}
                disabled={paso <= 1}
                className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-sky-400 hover:text-slate-950 font-semibold transition disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
              >
                ← Izquierda
              </button>

              <button
                type="button"
                onClick={() => irAPaso(paso + 1)}
                disabled={paso >= TOTAL_PASOS}
                className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-sky-400 hover:text-slate-950 font-semibold transition disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
              >
                Derecha →
              </button>

              <span className="h-4 w-px bg-white/25 mx-0.5" />

              <button
                type="button"
                onClick={reducirZoom}
                aria-label="Reducir zoom"
                className="px-2 py-1 hover:text-sky-300 transition cursor-pointer"
              >
                −
              </button>
              <button
                type="button"
                onClick={aumentarZoom}
                aria-label="Ampliar zoom y mover hacia abajo"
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

/* ============================================================================
   SECCIÓN 4: TARJETAS INFERIORES (CARRUSEL + INFORMACIÓN + BIENVENIDA)
============================================================================ */
function CarruselPromocion({ imagenes = [], promocion = "Promoción 2026" }) {
  const [indice, setIndice] = useState(0);

  const lista = Array.isArray(imagenes)
    ? imagenes
        .map((item, idx) =>
          typeof item === "string"
            ? { url: item, titulo: `Imagen ${idx + 1}` }
            : {
                url: item?.url || "",
                titulo: item?.titulo || `Imagen ${idx + 1}`,
              }
        )
        .filter((item) => Boolean(item.url))
    : [];

  useEffect(() => {
    if (lista.length <= 1) return;
    const intervalo = setInterval(() => {
      setIndice((prev) => (prev + 1) % lista.length);
    }, 3800);
    return () => clearInterval(intervalo);
  }, [lista.length]);

  useEffect(() => {
    if (indice >= lista.length) {
      setIndice(0);
    }
  }, [indice, lista.length]);

  const actual = lista[indice] || null;

  return (
    <article
      id="carrusel-promocion"
      className="rounded-2xl bg-gradient-to-b from-white via-[#f7faff] to-[#e9f1fc] border-2 border-white shadow-lg p-5 text-[#0e2d66] flex flex-col justify-between gap-3.5"
    >
      <div className="text-center border-b border-blue-950/10 pb-2.5">
        <h2
          className="text-2xl font-bold text-[#0f3170]"
          style={{ fontFamily: "var(--font-display), Georgia, serif" }}
        >
          Nuestra Promoción
        </h2>
        <p className="text-xs italic text-slate-600 mt-0.5">
          Compartimos momentos, construimos historias...
        </p>
      </div>

      <div className="relative w-full aspect-[16/10] rounded-xl overflow-hidden bg-slate-200/80 border border-blue-950/15 flex items-center justify-center">
        {actual && (
          <img
            src={actual.url}
            alt={actual.titulo}
            className="w-full h-full object-cover transition-all duration-500"
          />
        )}

        {lista.length > 1 && (
          <>
            <button
              type="button"
              onClick={() =>
                setIndice((p) => (p - 1 + lista.length) % lista.length)
              }
              aria-label="Foto anterior"
              className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 hover:bg-white text-[#0f3170] font-bold shadow flex items-center justify-center cursor-pointer"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => setIndice((p) => (p + 1) % lista.length)}
              aria-label="Foto siguiente"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 hover:bg-white text-[#0f3170] font-bold shadow flex items-center justify-center cursor-pointer"
            >
              ›
            </button>
          </>
        )}
      </div>

      <div className="text-center space-y-2.5">
        <p
          className="text-lg font-bold italic text-[#0f3170]"
          style={{ fontFamily: "var(--font-display), Georgia, serif" }}
        >
          {promocion}
        </p>
        <a
          href="#carrusel-promocion"
          onClick={(e) => {
            if (lista.length > 1) {
              e.preventDefault();
              setIndice((p) => (p + 1) % lista.length);
            }
          }}
          className="inline-flex items-center justify-center rounded-lg bg-[#1d6fe8] hover:bg-[#155bc4] text-white text-xs font-semibold px-4 py-2 shadow transition"
        >
          Ver Galería ›
        </a>
      </div>
    </article>
  );
}

function InformacionActoCard({ datos }) {
  return (
    <article
      id="informacion-acto"
      className="rounded-2xl bg-gradient-to-b from-white via-[#f7faff] to-[#e9f1fc] border-2 border-white shadow-lg p-5 text-[#0e2d66] flex flex-col justify-between gap-3.5"
    >
      <div className="text-center border-b border-blue-950/10 pb-2.5">
        <h2
          className="text-2xl font-bold text-[#0f3170]"
          style={{ fontFamily: "var(--font-display), Georgia, serif" }}
        >
          Información del Acto
        </h2>
      </div>

      <div className="space-y-3 text-center py-1">
        <div>
          <p className="text-xs font-medium text-slate-500">Fecha</p>
          <p className="text-sm sm:text-base font-bold text-[#0f3170]">
            {datos.fecha || "16 de Diciembre de 2026"}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-500">Horario</p>
          <p className="text-sm sm:text-base font-bold text-[#0f3170]">
            {datos.hora || "09:00"} horas
          </p>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-500">Lugar</p>
          <p className="text-sm sm:text-base font-bold text-[#0f3170]">
            {datos.lugar || "Sede Institucional"}
          </p>
        </div>
      </div>

      <div className="text-center pt-1">
        <a
          href="#sobre-invitacion"
          className="inline-flex items-center justify-center rounded-lg bg-[#1d6fe8] hover:bg-[#155bc4] text-white text-xs font-semibold px-4 py-2 shadow transition"
        >
          ✓ Confirmar Asistencia
        </a>
      </div>
    </article>
  );
}

function BienvenidaInstitucionalCard({ datos }) {
  return (
    <article className="rounded-2xl bg-gradient-to-b from-white via-[#f7faff] to-[#e9f1fc] border-2 border-white shadow-lg p-5 text-[#0e2d66] flex flex-col items-center justify-between text-center gap-4">
      <h2
        className="text-2xl sm:text-3xl font-bold italic text-[#0f3170]"
        style={{ fontFamily: "var(--font-display), Georgia, serif" }}
      >
        ¡Los esperamos!
      </h2>

      <p className="text-xs sm:text-sm italic font-semibold text-[#183b7a] max-w-[230px]">
        “Una institución con historia, compromiso y futuro”
      </p>

      {datos.escudoUrl && (
        <img
          src={datos.escudoUrl}
          alt="Escudo institucional"
          className="w-20 h-20 object-contain drop-shadow"
        />
      )}
    </article>
  );
}

/* ============================================================================
   SECCIÓN 5: PIE DE PÁGINA
============================================================================ */
function PieInstitucional({ datos }) {
  return (
    <footer
      id="pie-institucional"
      className="relative z-10 w-full max-w-6xl rounded-xl bg-gradient-to-r from-[#0a2454] via-[#123b82] to-[#0a2454] border border-white/40 px-4 py-2.5 text-center text-[11px] sm:text-xs text-sky-100 shadow-lg"
    >
      {datos.institucion} | {datos.localidad || "Anillaco - Castro Barros"}
    </footer>
  );
}

/* ============================================================================
   CONTENEDOR PRINCIPAL
============================================================================ */
const INVITACION_INICIAL = {
  institucion: "Colegio Provincial Presbítero Virgilio Carlos Ferreyra",
  localidad: "Anillaco - Castro Barros",
  titulo: "Acto de Colación",
  promocion: "Promoción 2026",
  fecha: "16 de Diciembre de 2026",
  hora: "09:00",
  lugar: "Sede Institucional",
  mensaje:
    "Una trayectoria de compromiso, educación y sueños compartidos",
  escudoUrl: "",
};

export default function SistemaInvitacionColacion() {
  const [datos, setDatos] = useState(INVITACION_INICIAL);
  const [imagenExterior, setImagenExterior] = useState("");
  const [imagenInterior, setImagenInterior] = useState("");
  const [imagenesCarrusel, setImagenesCarrusel] = useState([]);

  useEffect(() => {
    getDoc(DOC_INVITACION)
      .then((snap) => {
        if (!snap.exists()) return;
        const guardado = snap.data();
        const {
          imagenExterior: ext,
          imagenInterior: int,
          caras,
          carrusel,
          imagenesGaleria,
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

        const listaGaleria = Array.isArray(carrusel)
          ? carrusel
          : Array.isArray(imagenesGaleria)
          ? imagenesGaleria
          : [];
        setImagenesCarrusel(listaGaleria);
      })
      .catch((err) => console.error("Error cargando invitación:", err));
  }, []);

  return (
    <section
      id="inicio"
      className="relative min-h-screen w-full py-5 sm:py-8 px-3 sm:px-6 flex flex-col items-center justify-start gap-6 text-[#0e2d66] overflow-x-hidden"
      style={{
        background:
          "linear-gradient(180deg, #dbeafe 0%, #eff6ff 38%, #bfdbfe 75%, #93c5fd 100%)",
      }}
    >
      <LluviaEstrellas />

      <EncabezadoColacion datos={datos} />

      <SeccionSobreYModal

        imagenExterior={imagenExterior}
        imagenInterior={imagenInterior}
        promocion={datos.promocion}
      />

      <div className="relative z-10 w-full max-w-6xl grid grid-cols-1 md:grid-cols-3 gap-5">
        <CarruselPromocion
          imagenes={imagenesCarrusel}
          promocion={datos.promocion}
        />
        <InformacionActoCard datos={datos} />
        <BienvenidaInstitucionalCard datos={datos} />
      </div>

      <PieInstitucional datos={datos} />
    </section>
  );
}