// src/components/invitaciones/TarjetaInvitacionPublica.jsx
"use client";

import { useState, useEffect, useRef } from "react";
import {
  INVITACION_POR_DEFECTO,
  obtenerInvitacionUnica,
  registrarConfirmacionPadre,
} from "@/services/invitacionesPadresService";

function LienzoEstrellasColacion() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animacionId;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    const colores = ["#f8fafc", "#cbd5e1", "#bae6fd", "#7dd3fc"];

    const lluviaFondo = Array.from({ length: 55 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: Math.random() * 0.9 + 0.35,
      size: Math.random() * 3.2 + 1.8,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.025,
      alpha: Math.random() * 0.45 + 0.2,
      color: colores[Math.floor(Math.random() * colores.length)],
    }));

    const particulas = [];

    const crearEstrellasEn = (x, y, cantidad = 2) => {
      for (let i = 0; i < cantidad; i++) {
        particulas.push({
          x: x + (Math.random() - 0.5) * 12,
          y: y + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 1.1,
          vy: Math.random() * 1.8 + 0.9,
          size: Math.random() * 4.4 + 2.8,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.06,
          alpha: 0.95,
          decay: Math.random() * 0.018 + 0.012,
          color: colores[Math.floor(Math.random() * colores.length)],
        });
      }
      if (particulas.length > 220) {
        particulas.splice(0, particulas.length - 220);
      }
    };

    const handleMouseMove = (e) => crearEstrellasEn(e.clientX, e.clientY, 2);
    const handleTouchMove = (e) => {
      const touch = e.touches?.[0];
      if (touch) crearEstrellasEn(touch.clientX, touch.clientY, 2);
    };
    const handleClick = (e) => crearEstrellasEn(e.clientX, e.clientY, 10);

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("click", handleClick, { passive: true });

    const dibujarEstrella = (x, y, radio, rotacion, color, alpha, glow = 7) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotacion);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = glow;

      ctx.beginPath();
      const puntas = 5;
      const radioInterno = radio * 0.4;
      for (let i = 0; i < puntas * 2; i++) {
        const r = i % 2 === 0 ? radio : radioInterno;
        const angulo = (i * Math.PI) / puntas;
        const px = Math.cos(angulo) * r;
        const py = Math.sin(angulo) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (const s of lluviaFondo) {
        s.x += s.vx;
        s.y += s.vy;
        s.rotation += s.vRot;

        if (s.y > height + 15) {
          s.y = -15;
          s.x = Math.random() * width;
        }
        if (s.x < -15) s.x = width + 15;
        if (s.x > width + 15) s.x = -15;

        dibujarEstrella(s.x, s.y, s.size, s.rotation, s.color, s.alpha, 5);
      }

      for (let i = particulas.length - 1; i >= 0; i--) {
        const p = particulas[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.03;
        p.rotation += p.vRot;
        p.alpha -= p.decay;

        if (p.alpha <= 0 || p.y > height + 20) {
          particulas.splice(i, 1);
          continue;
        }

        dibujarEstrella(p.x, p.y, p.size, p.rotation, p.color, p.alpha, 8);
      }

      animacionId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animacionId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("click", handleClick);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-40 print:hidden"
    />
  );
}

function CarruselAlumnos({ fotos = [] }) {
  const [indice, setIndice] = useState(0);

  useEffect(() => {
    if (indice >= fotos.length) setIndice(0);
  }, [fotos.length, indice]);

  if (!Array.isArray(fotos) || fotos.length === 0) return null;

  const actual = fotos[indice] || fotos[0];
  const anterior = () => setIndice((prev) => (prev - 1 + fotos.length) % fotos.length);
  const siguiente = () => setIndice((prev) => (prev + 1) % fotos.length);

  return (
    <div className="space-y-2.5 text-left">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          Galería de la promoción
        </span>
        <span className="text-[11px] font-medium text-slate-400 tabular-nums">
          {indice + 1} / {fotos.length}
        </span>
      </div>

      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-950 shadow-inner">
        <img
          src={actual.url}
          alt={actual.epigrafe || "Fotografía de estudiantes"}
          className="h-full w-full object-cover transition-all duration-500"
        />

        {fotos.length > 1 && (
          <>
            <button
              type="button"
              onClick={anterior}
              aria-label="Foto anterior"
              className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-slate-950/65 text-white backdrop-blur-xs border border-white/20 hover:bg-slate-950/85 transition cursor-pointer"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={siguiente}
              aria-label="Foto siguiente"
              className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-slate-950/65 text-white backdrop-blur-xs border border-white/20 hover:bg-slate-950/85 transition cursor-pointer"
            >
              ›
            </button>
          </>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 pt-0.5">
        <p className="text-xs sm:text-[13px] text-slate-600 italic">
          {actual.epigrafe || "Egresados — Ciclo Lectivo 2026"}
        </p>

        {fotos.length > 1 && (
          <div className="flex items-center gap-1.5 shrink-0">
            {fotos.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIndice(i)}
                aria-label={`Ir a foto ${i + 1}`}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  i === indice ? "w-5 bg-[#0c2347]" : "w-1.5 bg-slate-300 hover:bg-slate-400"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function construirUrlMaps(invitacion) {
  const custom = String(invitacion.ubicacionMaps || "").trim();
  if (custom) {
    if (/^https?:\/\//i.test(custom)) return custom;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(custom)}`;
  }
  const consulta = `${invitacion.lugar || ""} ${invitacion.institucion || ""}`.trim();
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(consulta || "La Rioja Argentina")}`;
}

export default function TarjetaInvitacionPublica({ invitacion: invitacionInicial }) {
  const [invitacion, setInvitacion] = useState(invitacionInicial || INVITACION_POR_DEFECTO);
  const [cargando, setCargando] = useState(!invitacionInicial);
  const [estadoSobre, setEstadoSobre] = useState(invitacionInicial ? "abierto" : "cerrado");
  const [copiado, setCopiado] = useState(false);

  const [nombrePadre, setNombrePadre] = useState("");
  const [alumnoDni, setAlumnoDni] = useState("");
  const [presente, setPresente] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [confirmadoMsg, setConfirmadoMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (invitacionInicial) {
      setInvitacion(invitacionInicial);
      setCargando(false);
      return;
    }

    obtenerInvitacionUnica()
      .then((data) => {
        if (data) setInvitacion(data);
      })
      .catch((err) => console.error(err))
      .finally(() => setCargando(false));
  }, [invitacionInicial]);

  const abrirSobre = () => {
    if (estadoSobre !== "cerrado") return;
    setEstadoSobre("abriendo");
    setTimeout(() => {
      setEstadoSobre("abierto");
    }, 1150);
  };

  const compartirEnlace = () => {
    if (typeof window === "undefined") return;
    navigator.clipboard?.writeText(window.location.href);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2200);
  };

  const handleConfirmar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setConfirmadoMsg("");
    setErrorMsg("");

    try {
      if (!nombrePadre.trim()) {
        throw new Error("Ingresá tu nombre y apellido.");
      }
      await registrarConfirmacionPadre({
        nombrePadre,
        alumnoDni,
        presente,
      });
      setConfirmadoMsg("Confirmación registrada correctamente.");
      setNombrePadre("");
      setAlumnoDni("");
    } catch (err) {
      setErrorMsg(err.message || "No se pudo registrar la confirmación.");
    } finally {
      setEnviando(false);
    }
  };

  if (cargando) {
    return (
      <div className="min-h-screen bg-[#050d1c] py-8 px-4 flex items-center justify-center text-sm font-medium text-sky-200/80">
        Cargando invitación…
      </div>
    );
  }

  const programaLista =
    Array.isArray(invitacion.programaActo) && invitacion.programaActo.length > 0
      ? invitacion.programaActo
      : INVITACION_POR_DEFECTO.programaActo;

  const fotosLista = Array.isArray(invitacion.fotosAlumnos) ? invitacion.fotosAlumnos : [];
  const urlMaps = construirUrlMaps(invitacion);

  return (
    <div
      className="relative min-h-screen py-10 px-4 flex flex-col items-center justify-center text-slate-900 overflow-x-hidden"
      style={{
        background:
          "radial-gradient(ellipse at top, #132c57 0%, #07142b 52%, #030812 100%)",
      }}
    >
      <LienzoEstrellasColacion />

      {/* ================= SOBRE CERRADO / ABRIÉNDOSE ================= */}
      {estadoSobre !== "abierto" && (
        <div className="relative z-10 w-full max-w-md flex flex-col items-center gap-6 select-none">
          <div className="text-center space-y-1.5">
            <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-sky-200/80">
              Acto de Colación • 2026
            </p>
            <h1
              className="text-xl sm:text-2xl font-semibold text-white tracking-wide"
              style={{ fontFamily: "var(--font-display), Georgia, serif" }}
            >
              {invitacion.institucion}
            </h1>
          </div>

          <div
            onClick={abrirSobre}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") abrirSobre();
            }}
            aria-label="Abrir invitación"
            className="relative w-80 sm:w-96 h-56 sm:h-64 mt-10 cursor-pointer group"
            style={{ perspective: "1100px" }}
          >
            <div className="absolute -bottom-3 inset-x-6 h-6 bg-sky-300/15 blur-xl rounded-full transition-transform duration-500 group-hover:scale-105" />

            <div
              className="relative w-full h-full rounded-2xl shadow-2xl border border-slate-300/35 overflow-visible"
              style={{
                background: "linear-gradient(155deg, #0e254a 0%, #08162e 65%, #040b18 100%)",
              }}
            >
              {/* Forro interior celeste pálido */}
              <div
                className="absolute inset-x-3 top-2 h-24 rounded-t-xl opacity-95"
                style={{
                  background: "linear-gradient(180deg, #f0f9ff 0%, #e0f2fe 100%)",
                }}
              />

              {/* Carta saliendo */}
              <div
                className={`absolute left-4 right-4 rounded-xl border border-slate-200 shadow-lg p-4 text-center transition-all duration-700 ease-out ${
                  estadoSobre === "abriendo"
                    ? "-top-24 sm:-top-28 opacity-100 scale-100 z-20"
                    : "top-5 opacity-95 scale-95 z-10 group-hover:top-3"
                }`}
                style={{
                  background: "linear-gradient(180deg, #ffffff 0%, #f8fbff 100%)",
                }}
              >
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-700">
                  {invitacion.subtitulo}
                </p>
                <p
                  className="text-base sm:text-lg font-semibold text-slate-900 mt-1 line-clamp-2"
                  style={{ fontFamily: "var(--font-display), Georgia, serif" }}
                >
                  {invitacion.titulo}
                </p>
                <div className="mt-2 inline-flex items-center gap-2 text-[11px] font-medium text-slate-600 bg-sky-50 border border-sky-200/80 px-2.5 py-0.5 rounded-full">
                  <span>{invitacion.fecha || "Fecha a confirmar"}</span>
                  {invitacion.hora && <span>• {invitacion.hora} hs</span>}
                </div>
              </div>

              {/* Solapa superior */}
              <div
                className="absolute top-0 left-0 right-0 h-32 sm:h-36 origin-top transition-transform duration-700 ease-in-out"
                style={{
                  transform:
                    estadoSobre === "abriendo" ? "rotateX(180deg)" : "rotateX(0deg)",
                  zIndex: estadoSobre === "abriendo" ? 5 : 30,
                  clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                  background: "linear-gradient(180deg, #132e59 0%, #0a1b38 100%)",
                  boxShadow: "inset 0 -1px 0 rgba(226, 232, 240, 0.35)",
                }}
              />

              {/* Solapas frontales */}
              <div
                className="absolute inset-0 rounded-2xl pointer-events-none z-20"
                style={{
                  clipPath: "polygon(0 0, 50% 54%, 0 100%)",
                  background: "linear-gradient(135deg, #112952 0%, #07142b 100%)",
                }}
              />
              <div
                className="absolute inset-0 rounded-2xl pointer-events-none z-20"
                style={{
                  clipPath: "polygon(100% 0, 50% 54%, 100% 100%)",
                  background: "linear-gradient(225deg, #112952 0%, #07142b 100%)",
                }}
              />
              <div
                className="absolute inset-0 rounded-2xl pointer-events-none z-20"
                style={{
                  clipPath: "polygon(0 100%, 50% 48%, 100% 100%)",
                  background: "linear-gradient(0deg, #040b18 0%, #0d2245 100%)",
                  borderTop: "1px solid rgba(203, 213, 225, 0.28)",
                }}
              />

              {/* Sello plateado sobrio */}
              <div
                className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-30 flex flex-col items-center justify-center w-14 h-14 rounded-full border border-white/80 shadow-xl text-slate-900 transition-all duration-500 ${
                  estadoSobre === "abriendo"
                    ? "opacity-0 scale-50 pointer-events-none"
                    : "opacity-100 scale-100 group-hover:scale-105"
                }`}
                style={{
                  background:
                    "linear-gradient(145deg, #f8fafc 0%, #cbd5e1 55%, #e0f2fe 100%)",
                }}
              >
                <span
                  className="text-xs font-semibold tracking-widest text-slate-900"
                  style={{ fontFamily: "var(--font-display), Georgia, serif" }}
                >
                  2026
                </span>
                <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-600">
                  Abrir
                </span>
              </div>

              <div className="absolute bottom-3 inset-x-0 z-30 text-center pointer-events-none">
                <span className="text-[11px] font-medium text-slate-200/90 tracking-wide">
                  {invitacion.cursoDestino || "Familias y Tutores"}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={abrirSobre}
            disabled={estadoSobre === "abriendo"}
            className="px-6 py-2.5 rounded-full text-xs font-semibold tracking-wider uppercase text-slate-950 border border-white/75 shadow-lg cursor-pointer transition hover:brightness-105 active:scale-95"
            style={{
              background: "linear-gradient(90deg, #e2e8f0 0%, #f0f9ff 50%, #cbd5e1 100%)",
            }}
          >
            {estadoSobre === "abriendo" ? "Abriendo sobre…" : "Abrir invitación"}
          </button>
        </div>
      )}

      {/* ================= INVITACIÓN DESPLEGADA ================= */}
      {estadoSobre === "abierto" && (
        <article className="relative z-10 w-full max-w-2xl bg-white border border-slate-200/90 rounded-3xl shadow-2xl overflow-hidden animate-[fadeInUp_0.55s_ease-out]">
          <style jsx>{`
            @keyframes fadeInUp {
              from {
                opacity: 0;
                transform: translateY(24px);
              }
              to {
                opacity: 1;
                transform: translateY(0);
              }
            }
          `}</style>

          {/* Cabecera azul marino */}
          <header
            className="text-white px-6 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-sky-200/20"
            style={{
              background: "linear-gradient(90deg, #051024 0%, #0c2347 55%, #051024 100%)",
            }}
          >
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-sky-300/90">
                Acto de Colación • Ciclo Lectivo 2026
              </p>
              <p className="text-xs font-semibold uppercase tracking-wider mt-0.5 text-slate-100">
                {invitacion.institucion}
              </p>
            </div>
            <div className="flex items-center gap-2 print:hidden">
              <span className="text-[11px] font-medium bg-white/10 text-sky-100 border border-white/15 px-3 py-1 rounded-full">
                {invitacion.cursoDestino || "Familias"}
              </span>
              {!invitacionInicial && (
                <button
                  type="button"
                  onClick={() => setEstadoSobre("cerrado")}
                  className="text-[11px] font-medium bg-white/10 hover:bg-white/20 text-slate-200 px-2.5 py-1 rounded-full transition cursor-pointer"
                >
                  Cerrar sobre
                </button>
              )}
            </div>
          </header>

          {/* Cuerpo editorial */}
          <div
            className="p-6 sm:p-10 space-y-7 text-center"
            style={{
              background: "linear-gradient(180deg, #ffffff 0%, #f8fbff 100%)",
            }}
          >
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-sky-700">
                {invitacion.subtitulo}
              </p>
              <h1
                className="text-3xl sm:text-5xl font-semibold text-[#08162e] leading-[1.12]"
                style={{ fontFamily: "var(--font-display), Georgia, serif" }}
              >
                {invitacion.titulo}
              </h1>
            </div>

            <div className="flex items-center justify-center gap-4">
              <span className="h-px w-16 bg-slate-200" />
              <span className="h-1.5 w-1.5 rotate-45 bg-sky-500/70" />
              <span className="h-px w-16 bg-slate-200" />
            </div>

            <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-xl mx-auto">
              {invitacion.mensaje}
            </p>

            {/* Carrusel de fotos de alumnos */}
            <CarruselAlumnos fotos={fotosLista} />

            {/* Datos del acto */}
            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 bg-sky-50/55 border border-slate-200/90 rounded-2xl py-4">
              <div className="px-4 py-2 sm:py-0">
                <span className="block font-semibold text-sky-800 uppercase tracking-[0.18em] text-[10px]">
                  Fecha
                </span>
                <span
                  className="font-semibold text-[#08162e] text-base sm:text-lg mt-0.5 block"
                  style={{ fontFamily: "var(--font-display), Georgia, serif" }}
                >
                  {invitacion.fecha || "A confirmar"}
                </span>
              </div>
              <div className="px-4 py-2 sm:py-0">
                <span className="block font-semibold text-sky-800 uppercase tracking-[0.18em] text-[10px]">
                  Horario
                </span>
                <span
                  className="font-semibold text-[#08162e] text-base sm:text-lg mt-0.5 block"
                  style={{ fontFamily: "var(--font-display), Georgia, serif" }}
                >
                  {invitacion.hora ? `${invitacion.hora} hs` : "A confirmar"}
                </span>
              </div>
              <div className="px-4 py-2 sm:py-0">
                <span className="block font-semibold text-sky-800 uppercase tracking-[0.18em] text-[10px]">
                  Lugar
                </span>
                <span
                  className="font-semibold text-[#08162e] text-base sm:text-lg mt-0.5 block"
                  style={{ fontFamily: "var(--font-display), Georgia, serif" }}
                >
                  {invitacion.lugar || "Institución"}
                </span>
              </div>
            </div>

            {/* Programa del acto */}
            <section className="bg-white border border-slate-200/90 rounded-2xl p-5 text-left space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h2
                  className="text-lg font-semibold text-[#08162e]"
                  style={{ fontFamily: "var(--font-display), Georgia, serif" }}
                >
                  Programa de la ceremonia
                </h2>
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-700">
                  Orden del acto
                </span>
              </div>
              <ol className="space-y-2 text-xs sm:text-sm text-slate-700">
                {programaLista.map((paso, idx) => (
                  <li key={idx} className="flex items-baseline gap-3">
                    <span className="text-[11px] font-semibold text-sky-700 tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, "0")}.
                    </span>
                    <span>{paso}</span>
                  </li>
                ))}
              </ol>
            </section>

            {/* Botones */}
            <div className="pt-1 flex flex-wrap items-center justify-center gap-2.5 print:hidden">
              <a
                href={urlMaps}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-sky-700 hover:bg-sky-800 text-white transition"
              >
                Ver ubicación en Maps
              </a>
              <button
                type="button"
                onClick={compartirEnlace}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300/80 transition cursor-pointer"
              >
                {copiado ? "Enlace copiado" : "Copiar enlace"}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#08162e] hover:bg-[#0e254a] text-white transition cursor-pointer"
              >
                Imprimir / PDF
              </button>
            </div>
          </div>

          {/* Confirmación RSVP */}
          <form
            onSubmit={handleConfirmar}
            className="bg-slate-50/90 border-t border-slate-200/80 p-5 sm:p-6 space-y-3 print:hidden"
          >
            <div className="flex items-center justify-between">
              <h2
                className="text-base font-semibold text-[#08162e]"
                style={{ fontFamily: "var(--font-display), Georgia, serif" }}
              >
                Confirmación de asistencia
              </h2>
              <span className="text-[11px] text-slate-500">Sin inicio de sesión</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <input
                type="text"
                required
                value={nombrePadre}
                onChange={(e) => setNombrePadre(e.target.value)}
                placeholder="Nombre y apellido de madre, padre o tutor"
                className="px-3 py-2 bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-sky-600"
              />
              <input
                type="text"
                value={alumnoDni}
                onChange={(e) => setAlumnoDni(e.target.value)}
                placeholder="D.N.I. del estudiante (opcional)"
                className="px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono focus:outline-none focus:border-sky-600"
              />
              <select
                value={presente ? "SI" : "NO"}
                onChange={(e) => setPresente(e.target.value === "SI")}
                className="px-3 py-2 bg-white border border-slate-300 rounded-xl font-medium focus:outline-none focus:border-sky-600"
              >
                <option value="SI">Confirmo asistencia</option>
                <option value="NO">No podré asistir</option>
              </select>
            </div>

            {confirmadoMsg && (
              <p className="text-xs font-semibold text-emerald-700">{confirmadoMsg}</p>
            )}
            {errorMsg && <p className="text-xs font-semibold text-red-600">{errorMsg}</p>}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={enviando}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-[#08162e] hover:bg-[#0e254a] text-sky-100 transition cursor-pointer"
              >
                {enviando ? "Enviando…" : "Enviar confirmación"}
              </button>
            </div>
          </form>
        </article>
      )}
    </div>
  );
}