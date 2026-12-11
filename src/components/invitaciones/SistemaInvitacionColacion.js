// src/components/invitaciones/SistemaInvitacionColacion.js
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

const DOC_INVITACION = doc(db, "colacion_invitaciones", "principal");
const POSICIONES_TERCIOS = ["0% 0%", "50% 0%", "100% 0%"];
const CURVA_BISAGRA = "cubic-bezier(0.22, 1, 0.36, 1)";
const TOTAL_PASOS = 9;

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

      {/* Sombra del pliegue en la bisagra */}
      <div
        className="absolute inset-0 pointer-events-none transition-all duration-700"
        style={{
          background: gradienteBisagra,
          transitionTimingFunction: CURVA_BISAGRA,
        }}
      />

      {/* Línea sutil de bisagra */}
      <div
        className={`absolute inset-y-0 w-px pointer-events-none bg-white/20 ${
          bisagra === "left center" ? "left-0" : "right-0"
        }`}
      />
    </div>
  );
}

/*
  Hoja física con bisagra 3D:
  - Frente y dorso solidarios en el mismo cuerpo 3D (sin espejo).
  - Permanece montada en su slot para animar el ángulo de bisagra con fluidez.
*/
function HojaBisagraReal({
  visible = true,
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

  return (
    <div
      className={`relative h-full shrink-0 transition-all duration-700 ${
        visible
          ? "w-[62vw] max-w-[230px] sm:w-[178px] md:w-[208px] opacity-100"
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

/*
  Secuencia encadenada de 9 pasos:
  1. Exterior Derecha (2)
  2. Giro Exterior Derecha (2) junto a Interior Izquierda (0)
  3. Interior Izquierda (0) — Exterior Izquierda (0)
  4. Giro Exterior Izquierda (0) junto a Interior Derecha (2)
  5. Interior Izquierda (0) — Interior Centro (1) — Interior Derecha (2)
  6. Giro hacia Exterior
  7. Exterior Izquierda (0) — Exterior Centro (1) — Exterior Derecha (2)
  8. Cierre hacia adentro Exterior Izquierda (0) y luego Exterior Derecha (2)
  9. Exterior Centro (1)
*/
function obtenerHojasPorPaso(paso, exteriorSrc, interiorSrc, enPliegue) {
  const sweep = enPliegue ? 1 : 0;

  switch (paso) {
    case 1:
      return {
        descripcion: "1. Exterior Derecha (2)",
        hojas: [
          {
            id: "hoja-izq",
            visible: false,
            bisagra: "right center",
            anguloY: 75,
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
            bisagra: "left center",
            anguloY: sweep ? -16 : 0,
            frenteSrc: exteriorSrc,
            frenteTercio: 2,
            dorsoSrc: interiorSrc,
            dorsoTercio: 0,
          },
        ],
      };

    case 2:
      return {
        descripcion: "2. Giro Exterior Derecha (2) junto a Interior Izquierda (0)",
        hojas: [
          {
            id: "hoja-izq",
            visible: false,
            bisagra: "right center",
            anguloY: 75,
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
            bisagra: "left center",
            anguloY: sweep ? -145 : -180,
            frenteSrc: exteriorSrc,
            frenteTercio: 2,
            dorsoSrc: interiorSrc,
            dorsoTercio: 0,
          },
        ],
      };

    case 3:
      return {
        descripcion: "3. Interior Izquierda (0) — Exterior Izquierda (0)",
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
            anguloY: sweep ? -18 : 0,
            frenteSrc: exteriorSrc,
            frenteTercio: 0,
            dorsoSrc: interiorSrc,
            dorsoTercio: 2,
          },
        ],
      };

    case 4:
      return {
        descripcion: "4. Giro Exterior Izquierda (0) junto a Interior Derecha (2)",
        hojas: [
          {
            id: "hoja-izq",
            visible: true,
            bisagra: "right center",
            anguloY: sweep ? 10 : 0,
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
            anguloY: sweep ? -145 : -180,
            frenteSrc: exteriorSrc,
            frenteTercio: 0,
            dorsoSrc: interiorSrc,
            dorsoTercio: 2,
          },
        ],
      };

    case 5:
      return {
        descripcion:
          "5. Interior Izquierda (0) — Interior Centro (1) — Interior Derecha (2)",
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

    case 6:
      return {
        descripcion: "6. Giro hacia Exterior",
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

    case 7:
      return {
        descripcion:
          "7. Exterior Izquierda (0) — Exterior Centro (1) — Exterior Derecha (2)",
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

    case 8:
      return {
        descripcion:
          "8. Cierre hacia adentro Exterior Izquierda (0) y luego Exterior Derecha (2)",
        hojas: [
          {
            id: "hoja-izq",
            visible: true,
            bisagra: "right center",
            anguloY: sweep ? 98 : 114,
            frenteSrc: exteriorSrc,
            frenteTercio: 0,
            dorsoSrc: interiorSrc,
            dorsoTercio: 0,
          },
          {
            id: "hoja-cen",
            visible: true,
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
            anguloY: sweep ? -98 : -114,
            frenteSrc: exteriorSrc,
            frenteTercio: 2,
            dorsoSrc: interiorSrc,
            dorsoTercio: 2,
          },
        ],
      };

    case 9:
    default:
      return {
        descripcion: "9. Exterior Centro (1)",
        hojas: [
          {
            id: "hoja-izq",
            visible: false,
            bisagra: "right center",
            anguloY: 120,
            frenteSrc: exteriorSrc,
            frenteTercio: 0,
            dorsoSrc: interiorSrc,
            dorsoTercio: 0,
          },
          {
            id: "hoja-cen",
            visible: true,
            bisagra: "center center",
            anguloY: sweep ? 14 : 0,
            frenteSrc: exteriorSrc,
            frenteTercio: 1,
            dorsoSrc: interiorSrc,
            dorsoTercio: 1,
          },
          {
            id: "hoja-der",
            visible: false,
            bisagra: "left center",
            anguloY: -120,
            frenteSrc: exteriorSrc,
            frenteTercio: 2,
            dorsoSrc: interiorSrc,
            dorsoTercio: 2,
          },
        ],
      };
  }
}

function VisorSobreYModal({ imagenExterior = "", imagenInterior = "" }) {
  const [modalAbierto, setModalAbierto] = useState(false);
  const [paso, setPaso] = useState(1);
  const [enPliegue, setEnPliegue] = useState(false);
  const [zoom, setZoom] = useState(1);
  const timerRef = useRef(null);

  const irAPaso = useCallback((nuevoPaso) => {
    const limitado = Math.max(1, Math.min(TOTAL_PASOS, nuevoPaso));
    setPaso(limitado);
    setEnPliegue(true);

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setEnPliegue(false);
    }, 450);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const abrirFolleto = () => {
    setModalAbierto(true);
    setZoom(1);
    irAPaso(1);
  };

  const cerrarModal = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setModalAbierto(false);
    setEnPliegue(false);
    setZoom(1);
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

  return (
    <div className="relative z-10 w-full flex flex-col items-center justify-center py-4 select-none">
      {/* SOBRE INICIAL CENTRADO */}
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
          onClick={abrirFolleto}
          className="hover:text-sky-300 transition cursor-pointer"
        >
          Abrir
        </button>
      </div>

      {/* MODAL RESPONSIVO PARA CELULAR Y ESCRITORIO */}
      {modalAbierto && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-between sm:justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-sm"
          onClick={cerrarModal}
        >
          <div
            className="relative w-full max-w-5xl h-full sm:h-auto flex flex-col items-center justify-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            {/* NOMBRE DEL PASO ACTUAL */}
            <div className="rounded-lg bg-[#1e222b]/95 border border-white/15 px-3 py-1.5 text-[11px] text-sky-200 text-center">
              {descripcion}
            </div>

            {/* LÁMINA CON BISAGRAS 3D */}
            <div
              className="w-full h-[56vh] sm:h-[70vh] max-h-[700px] flex items-stretch justify-center overflow-x-auto overflow-y-hidden px-2 transition-transform duration-300"
              style={{ transform: `scale(${zoom})` }}
            >
              {hojas.map((h) => (
                <HojaBisagraReal
                  key={h.id}
                  visible={h.visible}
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
            <div className="w-full max-w-[460px] sm:w-auto flex flex-wrap items-center justify-center gap-2 rounded-[12px] bg-[#343741] text-[#fafafa] px-3.5 py-2.5 text-xs shadow-lg border border-white/10">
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