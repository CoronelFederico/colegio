// src/components/invitaciones/TarjetaInvitacion.jsx
"use client";

import { useState, useEffect, useRef } from "react";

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
      vy: Math.random() * 0.85 + 0.3,
      size: Math.random() * 2.8 + 1.5,
      alpha: Math.random() * 0.5 + 0.2,
      color: colores[Math.floor(Math.random() * colores.length)],
    }));

    const rastro = [];
    const spawn = (x, y, n = 2) => {
      for (let i = 0; i < n; i++) {
        rastro.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 1,
          vy: Math.random() * 1.6 + 0.8,
          size: Math.random() * 3.8 + 2.2,
          alpha: 0.95,
          color: colores[Math.floor(Math.random() * colores.length)],
        });
      }
      if (rastro.length > 200) rastro.splice(0, rastro.length - 200);
    };

    const onMove = (e) => spawn(e.clientX, e.clientY, 2);
    const onTouch = (e) => {
      const t = e.touches?.[0];
      if (t) spawn(t.clientX, t.clientY, 2);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });

    const loop = () => {
      ctx.clearRect(0, 0, width, height);
      for (const s of estrellas) {
        s.x += s.vx;
        s.y += s.vy;
        if (s.y > height + 10) {
          s.y = -10;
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
      for (let i = rastro.length - 1; i >= 0; i--) {
        const p = rastro[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.018;
        if (p.alpha <= 0 || p.y > height + 15) {
          rastro.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      animId = requestAnimationFrame(loop);
    };

    loop();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("touchmove", onTouch);
    };
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-40" />;
}

export default function TarjetaInvitacion({ laminas = [], datos = {} }) {
  const [pagina, setPagina] = useState(0);

  const paginas =
    laminas.length > 0
      ? laminas
      : [
          { titulo: "Cara 1", subtitulo: datos.subtitulo || "Promoción 2026" },
          { titulo: "Cara 2", subtitulo: datos.titulo || "Acto de Colación" },
          { titulo: "Cara 3", subtitulo: datos.fecha || "Fecha a confirmar" },
        ];

  const actual = paginas[pagina] || paginas[0];

  

  return (
    <div
      className="relative min-h-screen py-8 px-4 flex flex-col items-center justify-center gap-5 text-white"
      style={{
        background:
          "radial-gradient(circle at top, #153366 0%, #081733 55%, #030917 100%)",
      }}
    >
      <LluviaEstrellas />

      <div className="relative z-10 w-full max-w-3xl rounded-3xl border border-slate-300/40 bg-[#07152e]/90 p-4 shadow-2xl space-y-3">
        <div className="relative aspect-[271/210] w-full rounded-2xl overflow-hidden border border-sky-200/30 bg-slate-950">
          {actual?.url ? (
            <img
              src={actual.url}
              alt={actual.titulo || `Cara ${pagina + 1}`}
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-[#0f2952] via-[#091b3a] to-[#040d21] space-y-2">
              <p className="text-xs uppercase tracking-widest text-sky-300">
                {actual?.titulo}
              </p>
              <p className="text-xl font-bold">{actual?.subtitulo}</p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setPagina((p) => (p - 1 + paginas.length) % paginas.length)}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            ‹ Anterior
          </button>

          <span className="text-xs text-sky-200 font-semibold">
            {pagina + 1} / {paginas.length}
          </span>

          <button
            type="button"
            onClick={() => setPagina((p) => (p + 1) % paginas.length)}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white cursor-pointer"
          >
            Siguiente ›
          </button>
        </div>
      </div>
    </div>
  );
}