"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { db } from "@/lib/firebase";
import { createPortal } from "react-dom";
import { collection, doc, getDoc, getDocs } from "firebase/firestore";
import { Calendar, Clock, MapPin } from "lucide-react";
import Image from "next/image";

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
function EncabezadoColacion({ datos }) {
  const escudoSrc = datos?.escudoUrl || "logo";

  return (
    <header className="relative z-20 w-full pt-4 sm:pt-6 px-3 sm:px-6 text-white select-none">
      {/* Cinta superior institucional */}
       {/* <div className="max-w-6xl mx-auto flex items-center justify-start gap-3 sm:gap-4">
        {escudoSrc ? (
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-lg bg-[#0B2342]/90 p-1 shadow-[0_0_18px_rgba(184,201,222,0.22)] border border-[#B8C9DE]/50 flex items-center justify-center shrink-0">
            <img
              src={datos?.escudoUrl || "/logo.png"}
              alt={`Escudo de ${datos?.institucion || "la institución"}`}
              className="w-full h-full object-contain"
            />
          </div>
        ) : (
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-lg bg-[#0B2342]/90 border border-[#B8C9DE]/45 flex items-center justify-center text-[10px] font-bold text-[#B8C9DE] shrink-0 font-ui">
            CPVCF
          </div>
        )}

        <span
          aria-hidden="true"
          className="h-9 sm:h-10 w-px bg-gradient-to-b from-transparent via-[#B8C9DE]/75 to-transparent shrink-0"
        />

        <div className="leading-tight">
          <p className="font-institucional text-[11px] sm:text-sm md:text-[15px] font-bold tracking-[0.08em] uppercase text-white drop-shadow-[0_2px_8px_rgba(6,19,38,0.85)]">
            {datos?.institucion ||
              "COLEGIO PROVINCIAL PRESBÍTERO VIRGILIO CARLOS FERREYRA"}
          </p>
          <p className="font-elegante text-sm sm:text-base italic text-[#B8C9DE] mt-0.5 drop-shadow-[0_1px_6px_rgba(6,19,38,0.85)]">
            {datos?.localidad || "Anillaco · Castro Barros"}
          </p>
        </div>
      </div>  */}

      {/* Título principal y subtítulo elegante */}
      <div className="max-w-5xl mx-auto mt-5 sm:mt-7 text-center">
        <div className="flex items-center justify-center gap-3 sm:gap-5">
          <span
            aria-hidden="true"
            className="hidden sm:block h-px flex-1 max-w-[140px] md:max-w-[200px] bg-gradient-to-r from-transparent via-[#B8C9DE]/55 to-[#B8C9DE]/85"
          />
          <h1 className="font-elegante text-3xl sm:text-4xl md:text-[44px] font-bold italic tracking-tight text-white drop-shadow-[0_4px_18px_rgba(6,19,38,0.9)]">
            {datos?.titulo || "Acto de Colación"}{" "}
            <span className="text-[#B8C9DE] font-semibold">
              · {datos?.promocion || "Promoción 2026"}
            </span>
          </h1>
          <span
            aria-hidden="true"
            className="hidden sm:block h-px flex-1 max-w-[140px] md:max-w-[200px] bg-gradient-to-l from-transparent via-[#B8C9DE]/55 to-[#B8C9DE]/85"
          />
        </div>

        <div className="mt-2 flex items-center justify-center gap-2.5 sm:gap-4 px-2">
          <span
            aria-hidden="true"
            className="h-px w-8 sm:w-20 bg-gradient-to-r from-transparent to-[#B8C9DE]/55"
          />
          <p className="font-elegante text-sm sm:text-lg italic text-[#B8C9DE] drop-shadow-[0_2px_10px_rgba(6,19,38,0.85)]">
            {datos?.mensaje ||
              "Una trayectoria de compromiso, educación y sueños compartidos"}
          </p>
          <span
            aria-hidden="true"
            className="h-px w-8 sm:w-20 bg-gradient-to-l from-transparent to-[#B8C9DE]/55"
          />
        </div>
      </div>
    </header>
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
   SECCIÓN 3: FONDO GENERAL SUPERIOR (100% ANCHO Y ALTO DE LA ZONA TARJETA)
============================================================================ */
function SeccionSobreYModal({
  imagenExterior = "",
  imagenInterior = "",
  imagenFondoTarjeta = "",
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
  const autoPaso3TimerRef = useRef(null);
  const ultimoPasoRef = useRef(1);

  const irAPaso = useCallback((nuevoPaso) => {
    const limitado = Math.max(1, Math.min(TOTAL_PASOS, nuevoPaso));
    ultimoPasoRef.current = limitado;
    setPaso(limitado);
    setZoom(1);
    setOffsetY(0);
    setEnPliegue(true);

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setEnPliegue(false);
    }, limitado === 1 ? 650 : 450);
  }, []);

  useEffect(() => {
    if (autoPaso3TimerRef.current) {
      clearTimeout(autoPaso3TimerRef.current);
      autoPaso3TimerRef.current = null;
    }

    if (!modalAbierto || paso !== 2) return;

    autoPaso3TimerRef.current = setTimeout(() => {
      irAPaso(3);
    }, 550);

    return () => {
      if (autoPaso3TimerRef.current) {
        clearTimeout(autoPaso3TimerRef.current);
        autoPaso3TimerRef.current = null;
      }
    };
  }, [modalAbierto, paso, irAPaso]);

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
      if (autoPaso3TimerRef.current) clearTimeout(autoPaso3TimerRef.current);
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
    if (autoPaso3TimerRef.current) clearTimeout(autoPaso3TimerRef.current);
    ultimoPasoRef.current = 1;
    setModalAbierto(false);
    setSobreAbriendo(false);
    setEnPliegue(false);
    setZoom(1);
    setOffsetY(0);
    setPaso(1);
  };

  const exteriorSrc = imagenExterior || imagenInterior;
  const interiorSrc = imagenInterior || imagenExterior;
  const { hojas } = obtenerHojasPorPaso(
    paso,
    exteriorSrc,
    interiorSrc,
    enPliegue
  );

  const cantidadVisibles = hojas.filter((h) => h.visible).length;
  const tieneFondo = Boolean(imagenFondoTarjeta);

  return (
    <div
      id="sobre-invitacion"
      className="relative z-10 w-full flex-1 flex flex-col items-center justify-center select-none overflow-hidden py-10 sm:py-14"
      style={
        tieneFondo
          ? {
              backgroundImage: `url("${imagenFondoTarjeta}")`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
            }
          : undefined
      }
    >
      {tieneFondo && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-sky-100/25 via-white/10 to-blue-900/20 pointer-events-none z-0"
        />
      )}

      {!modalAbierto && (
        <div className="relative z-10 w-full max-w-6xl mx-auto px-3 sm:px-6 flex flex-col items-center justify-center">
          <div className="w-full max-w-[440px] flex flex-col items-center">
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
              className="group relative w-full aspect-[4/2.8] rounded-[4px] bg-gradient-to-b from-[#729dd0] via-[#648ec0] to-[#557dad] shadow-[0_18px_36px_rgba(10,36,84,0.35)] border border-[#9cc2f0]/80 flex items-center justify-center overflow-visible cursor-pointer transition-transform duration-300 hover:scale-[1.015]"
            >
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

              <div className="relative z-10 w-full h-full rounded-[4px] overflow-hidden bg-gradient-to-b from-[#6c96c9] via-[#618ac0] to-[#547aad]">
                <div
                  style={{ clipPath: "polygon(0 0, 50% 58%, 100% 0)" }}
                  className="absolute inset-0 bg-black/15 translate-y-[2px]"
                />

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

            <div className="w-[54%] h-2.5 -mt-0.5 rounded-b-xl bg-gradient-to-b from-[#f8fafc] to-[#cbd5e1] shadow-md border-x border-b border-slate-300/80" />
          </div>

          <button
            type="button"
            onClick={abrirFolleto}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#2563eb] to-[#103275] hover:from-[#3b82f6] hover:to-[#164296] text-white px-6 py-2.5 text-xs sm:text-sm font-semibold shadow-lg border border-white/80 transition cursor-pointer"
          >
            <span>
              {sobreAbriendo ? "Abriendo invitación..." : "Abrir invitación"}
            </span>
          </button>
        </div>
      )}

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
                  onClick={() => irAPaso(paso === 3 ? 1 : paso - 1)}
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
/* ============================================================================
   SECCIÓN 4: FONDO GENERAL INFERIOR (100% ANCHO Y ALTO HASTA EL PIE)
============================================================================ */
function CarruselPromocion({ imagenes = [] }) {
  const [indice, setIndice] = useState(0);
  const [touchStartX, setTouchStartX] = useState(null);

  const lista = Array.isArray(imagenes)
    ? imagenes
        .map((item, idx) =>
          typeof item === "string"
            ? { id: `img_${idx}`, url: item, titulo: `Imagen ${idx + 1}` }
            : {
                id: item?.id || `img_${idx}`,
                url: item?.url || "",
                titulo: item?.titulo || `Imagen ${idx + 1}`,
              }
        )
        .filter((item) => Boolean(item.url))
    : [];

  const total = lista.length;

  useEffect(() => {
    if (total <= 1) return;
    const intervalo = setInterval(() => {
      setIndice((prev) => (prev + 1) % total);
    }, 3800);
    return () => clearInterval(intervalo);
  }, [total]);

  useEffect(() => {
    if (indice >= total && total > 0) {
      setIndice(0);
    }
  }, [indice, total]);

  const irAnterior = () => {
    if (total <= 1) return;
    setIndice((p) => (p - 1 + total) % total);
  };

  const irSiguiente = () => {
    if (total <= 1) return;
    setIndice((p) => (p + 1) % total);
  };

  const obtenerOffset = (idx) => {
    if (total === 0) return 0;
    let diff = idx - indice;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  };

  return (
<article
      id="carrusel-promocion"
      className="rounded-2xl bg-gradient-to-b from-[#0B2342]/90 via-[#081931]/90 to-[#061326]/95 backdrop-blur-md border border-[#B8C9DE]/45 shadow-[0_12px_30px_rgba(6,19,38,0.75)] px-10 py-4 text-white flex flex-col items-center justify-between gap-3"
    >
      {/* Título con líneas a los lados */}
      <div className="w-full flex items-center justify-center gap-2.5">
        <span
          aria-hidden="true"
          className="h-px flex-1 max-w-[54px] bg-gradient-to-r from-transparent to-[#B8C9DE]/70"
        />
        <h2 className="font-elegante text-xl sm:text-2xl italic font-semibold text-white tracking-wide">
          Nuestra Promoción
        </h2>
        <span
          aria-hidden="true"
          className="h-px flex-1 max-w-[54px] bg-gradient-to-l from-transparent to-[#B8C9DE]/70"
        />
      </div>

      {/* Franja apaisada centrada en el cuadro con efecto slide / coverflow */}
      <div
        className="relative my-auto w-full h-[140px] sm:h-[200px] rounded-xl overflow-hidden bg-[#061326]/80 border border-[#B8C9DE]/35 flex items-center justify-center select-none"
        style={{ perspective: "10000px" }}
        onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchStartX === null) return;
          const deltaX = e.changedTouches[0].clientX - touchStartX;
          if (deltaX > 35) irAnterior();
          if (deltaX < -35) irSiguiente();
          setTouchStartX(null);
        }}
      >
        {total === 0 ? (
          <span className="font-ui text-xs text-[#B8C9DE]/70">
            Cargando imagenes
          </span>
        ) : (
          lista.map((item, idx) => {
            const offset = obtenerOffset(idx);
            const absOffset = Math.abs(offset);
            if (absOffset > 1 && total > 2) return null;

            const esCentro = offset === 0;
            const offsetVisual = total === 2 && !esCentro ? 1 : offset;
            const desplazamientoX = offsetVisual * 22;
            const escala = esCentro ? 1 : 0.86;
            const rotacionY = offsetVisual * -14;
            const opacidad = esCentro ? 1 : 0.55;

            return (
              <div
                key={item.id}
                onClick={() => !esCentro && setIndice(idx)}
                style={{
                  transform: `translateX(${desplazamientoX}%) scale(${escala}) rotateY(${rotacionY}deg)`,
                  opacity: opacidad,
                  zIndex: esCentro ? 20 : 10,
                }}
                className={`absolute w-[84%] h-[90%] rounded-lg overflow-hidden border border-[#B8C9DE]/50 shadow-md transition-all duration-500 ease-out ${
                  esCentro ? "cursor-default" : "cursor-pointer"
                }`}
              >
                <img
                  src={item.url}
                  alt={item.titulo}
                  draggable={false}
                  className="w-full h-full object-cover"
                />
              </div>
            );
          })
        )}

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={irAnterior}
              aria-label="Foto anterior"
              className="absolute left-1.5 top-1/2 -translate-y-1/2 z-30 w-6 h-6 rounded-full bg-[#061326]/75 hover:bg-[#163B65] text-white border border-[#B8C9DE]/40 text-xs flex items-center justify-center transition cursor-pointer"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={irSiguiente}
              aria-label="Foto siguiente"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 z-30 w-6 h-6 rounded-full bg-[#061326]/75 hover:bg-[#163B65] text-white border border-[#B8C9DE]/40 text-xs flex items-center justify-center transition cursor-pointer"
            >
              ›
            </button>
          </>
        )}
      </div>
    </article>
  );
}

function InformacionActoCard({ datos }) {
  return (
    <article
      id="informacion-acto"
      className="group rounded-2xl bg-gradient-to-b from-[#0B2342]/90 via-[#081931]/90 to-[#061326]/95 backdrop-blur-md border border-[#B8C9DE]/45 shadow-[0_12px_30px_rgba(6,19,38,0.75)] px-5 py-4 text-white flex flex-col items-center justify-between gap-3"
    >
      {/* Título con líneas a los lados */}
      <div className="w-full flex items-center justify-center gap-2.5">
        <span
          aria-hidden="true"
          className="h-px flex-1 max-w-[48px] bg-gradient-to-r from-transparent to-[#B8C9DE]/70"
        />
        <h2 className="font-elegante text-xl sm:text-2xl italic font-semibold text-white tracking-wide">
          Información del Acto
        </h2>
        <span
          aria-hidden="true"
          className="h-px flex-1 max-w-[48px] bg-gradient-to-l from-transparent to-[#B8C9DE]/70"
        />
      </div>

      {/* 3 columnas centradas en el medio de la card */}
      <div className="my-auto w-full grid grid-cols-3 items-start text-center divide-x divide-[#B8C9DE]/25 py-1">
        <div className="px-1.5 flex flex-col items-center">
          <Calendar className="w-4 h-4 text-[#B8C9DE] mb-1 animate-pulse" />
          <span className="font-ui text-[10px] font-semibold uppercase tracking-wider text-[#B8C9DE]/85">
            Fecha
          </span>
          <p className="font-ui text-xs sm:text-[13px] font-bold text-white mt-0.5 leading-tight">
            {datos.fecha || "16 DIC. 2026"}
          </p>
        </div>

        <div className="px-1.5 flex flex-col items-center">
          <Clock className="w-4 h-4 text-[#B8C9DE] mb-1 transition-transform duration-500 group-hover:rotate-12" />
          <span className="font-ui text-[10px] font-semibold uppercase tracking-wider text-[#B8C9DE]/85">
            Horario
          </span>
          <p className="font-ui text-xs sm:text-[13px] font-bold text-white mt-0.5 leading-tight">
            {datos.hora || "09:00"} <span className="font-normal">Horas</span>
          </p>
        </div>

        <div className="px-1.5 flex flex-col items-center">
          <MapPin className="w-4 h-4 text-[#B8C9DE] mb-1 animate-bounce" />
          <span className="font-ui text-[10px] font-semibold uppercase tracking-wider text-[#B8C9DE]/85">
            Lugar
          </span>
          <p className="font-ui text-xs sm:text-[13px] font-bold text-white mt-0.5 leading-tight">
            {datos.lugar || "Sede Institucional"}
          </p>
        </div>
      </div>
    </article>
  );
}

function BienvenidaInstitucionalCard({ datos, logoUrl = "" }) {
  const srcLogo = datos?.logoUrl || logoUrl || "";

  return (
    <article
      id="bienvenida-institucional"
      className="rounded-2xl bg-gradient-to-b from-[#0B2342]/90 via-[#081931]/90 to-[#061326]/95 backdrop-blur-md border border-[#B8C9DE]/45 shadow-[0_12px_30px_rgba(6,19,38,0.75)] px-5 py-4 text-white flex flex-col items-center justify-between text-center gap-2.5"
    >
      {/* Encabezado: ¡Los esperamos! */}
      <div className="w-full flex items-center justify-center gap-2.5">
        <span
          aria-hidden="true"
          className="h-px flex-1 max-w-[46px] bg-gradient-to-r from-transparent to-[#B8C9DE]/70"
        />
        <h2 className="font-elegante text-xl sm:text-2xl italic font-semibold text-white tracking-wide">
          ¡Los esperamos!
        </h2>
        <span
          aria-hidden="true"
          className="h-px flex-1 max-w-[46px] bg-gradient-to-l from-transparent to-[#B8C9DE]/70"
        />
      </div>

      {/* Frase en el medio */}
      <p className="font-elegante text-xs sm:text-sm italic text-[#B8C9DE] max-w-[235px] leading-snug my-auto">
        “
        {datos?.mensaje ||
          "Una institución con historia, compromiso y futuro"}
        ”
      </p>



      {/* Logo de la institución debajo */}
      <div className="flex items-center justify-center pt-0.5">
        <div className="relative w-50 h-50 sm:w-60 sm:h-60  flex items-center justify-center shrink-0">
          <Image
            src={datos?.escudoUrl || "/logo.png"}
            alt={`Logo de ${datos?.institucion || "Colegio Provincial Presbítero Virgilio Carlos Ferreyra"}`}
            fill
            unoptimized
            className="object-contain p-1"
          />
        </div>
      </div>
    </article>
  );
}

function SeccionInferiorCompleta({
  datos,
  imagenesCarrusel,
  imagenFondoCards = "",
}) {
  const tieneFondoCards = Boolean(imagenFondoCards);

  return (
    <div
      id="seccion-cards"
      className="relative z-10 w-full flex-1 flex flex-col justify-between gap-6 overflow-hidden pt-8 sm:pt-12 pb-4 sm:pb-6"
      style={
        tieneFondoCards
          ? {
              backgroundImage: `url("${imagenFondoCards}")`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
            }
          : undefined
      }
    >
      {tieneFondoCards && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-sky-200/35 via-blue-100/25 to-blue-950/25 pointer-events-none z-0"
        />
      )}

      <div className="relative z-10 w-full max-w-6xl mx-auto px-3 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-5">
        <CarruselPromocion
          imagenes={imagenesCarrusel}
          promocion={datos.promocion}
        />
        <InformacionActoCard datos={datos} />
        <BienvenidaInstitucionalCard datos={datos} />
      </div>
{/* 
      <footer
        id="pie-institucional"
        className="relative z-10 w-full max-w-6xl mx-auto px-3 sm:px-6"
      >
        <div className="w-full rounded-xl bg-gradient-to-r from-[#0a2454] via-[#123b82] to-[#0a2454] border border-white/60 px-4 py-2.5 text-center text-[11px] sm:text-xs text-sky-100 shadow-lg">
          {datos.institucion} | {datos.localidad || "Anillaco - Castro Barros"}
        </div>
      </footer> */}
    </div>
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
  fecha: "16 de diciembre de 2026",
  hora: "09:00",
  lugar: "Local Escolar",
  mensaje: "Una trayectoria de compromiso, educación y sueños compartidos",
  escudoUrl: "",
};



export default function SistemaInvitacionColacion() {
  const [datos, setDatos] = useState(INVITACION_INICIAL);
  const [imagenExterior, setImagenExterior] = useState("");
  const [imagenInterior, setImagenInterior] = useState("");
  const [imagenFondoTarjeta, setImagenFondoTarjeta] = useState("");
  const [imagenFondoCards, setImagenFondoCards] = useState("");
  const [imagenesCarrusel, setImagenesCarrusel] = useState([]);

  useEffect(() => {
    let activo = true;

    async function cargarInvitacion() {
      try {
        const snapPrincipal = await getDoc(DOC_INVITACION);
        const dataPrincipal = snapPrincipal.exists()
          ? snapPrincipal.data()
          : {};

        const refSubCarrusel = collection(
          db,
          "colacion_invitaciones",
          "principal",
          "carrusel"
        );
        const snapSub = await getDocs(refSubCarrusel);
        const fotosSub = snapSub.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((item) => Boolean(item?.url));

        const carruselFinal =
          fotosSub.length > 0
            ? fotosSub
            : Array.isArray(dataPrincipal?.carrusel)
            ? dataPrincipal.carrusel.filter((item) =>
                typeof item === "string" ? Boolean(item) : Boolean(item?.url)
              )
            : [];

        if (!activo) return;

        const {
          imagenExterior: ext,
          imagenInterior: int,
          imagenFondoTarjeta: fondoTarjeta,
          imagenFondoCards: fondoCards,
          carrusel: _carruselViejo,
          actualizadoEn: _actualizadoEn,
          ...soloDatos
        } = dataPrincipal;

        setDatos((prev) => ({
          ...prev,
          ...soloDatos,
          titulo: soloDatos.titulo || prev.titulo,
          promocion: soloDatos.promocion || prev.promocion,
          fecha: soloDatos.fecha || prev.fecha,
          hora: soloDatos.hora || prev.hora,
          lugar: soloDatos.lugar || prev.lugar,
          mensaje: soloDatos.mensaje || prev.mensaje,
        }));

        setImagenExterior(ext || "");
        setImagenInterior(int || "");
        setImagenFondoTarjeta(fondoTarjeta || "");
        setImagenFondoCards(fondoCards || "");
        setImagenesCarrusel(carruselFinal);
      } catch (err) {
        console.error("Error cargando invitación en la vista:", err);
      }
    }

    cargarInvitacion();
    return () => {
      activo = false;
    };
  }, []);

  return (
    <section
      id="inicio"
      className="relative min-h-screen w-full flex flex-col justify-between gap-0 text-[#0e2d66] overflow-x-hidden"
      style={{
        background:
          "linear-gradient(180deg, #244D79   0%, #08182F  38%, #10294B   75%, #061326  100%)",
      }}
    >
      <LluviaEstrellas />

      <EncabezadoColacion datos={datos} />

      <SeccionSobreYModal
        imagenExterior={imagenExterior}
        imagenInterior={imagenInterior}
        imagenFondoTarjeta={imagenFondoTarjeta}
        promocion={datos.promocion}
      />

      <SeccionInferiorCompleta
        datos={datos}
        imagenesCarrusel={imagenesCarrusel}
        imagenFondoCards={imagenFondoCards}
      />
    </section>
  );
}