// src/components/invitaciones/ModuloInvitacionesPadres.jsx
"use client";

import { useState, useEffect } from "react";
import {
  INVITACION_POR_DEFECTO,
  obtenerInvitacionUnica,
  guardarInvitacionUnica,
} from "@/services/invitacionesPadresService";
import TarjetaInvitacionPublica from "@/components/invitaciones/TarjetaInvitacionPublica";

export default function ModuloInvitacionesPadres() {
  const [form, setForm] = useState(INVITACION_POR_DEFECTO);
  const [programaTexto, setProgramaTexto] = useState(
    INVITACION_POR_DEFECTO.programaActo.join("\n")
  );
  const [guardando, setGuardando] = useState(false);
  const [vistaPrevia, setVistaPrevia] = useState(true);
  const [mensaje, setMensaje] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    obtenerInvitacionUnica()
      .then((data) => {
        if (data) {
          setForm(data);
          setProgramaTexto(
            Array.isArray(data.programaActo) ? data.programaActo.join("\n") : ""
          );
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const handleGuardar = async (e) => {
    e.preventDefault();
    setGuardando(true);
    setMensaje("");
    setErrorMsg("");
    try {
      const guardada = await guardarInvitacionUnica({
        ...form,
        programaActo: programaTexto,
      });
      setForm(guardada);
      setProgramaTexto(
        Array.isArray(guardada.programaActo) ? guardada.programaActo.join("\n") : ""
      );
      setMensaje("Invitación del Acto de Colación guardada en el enlace único /invitacion.");
    } catch (err) {
      setErrorMsg(err.message || "Error al guardar la invitación.");
    } finally {
      setGuardando(false);
    }
  };

  const copiarEnlaceUnico = () => {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/invitacion`;
    navigator.clipboard?.writeText(url);
    setMensaje(`Enlace único copiado: ${url}`);
  };

  const datosPreview = {
    ...form,
    programaActo: programaTexto
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean),
  };

  return (
    <div className="space-y-6 text-slate-800">
      <form
        onSubmit={handleGuardar}
        className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-900 bg-sky-50 px-2.5 py-1 rounded-full border border-sky-200">
              Acto de Colación • Enlace Único /invitacion
            </span>
            <h3 className="text-lg font-black text-slate-900 mt-1">
              Configurar Tarjeta de Invitación
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copiarEnlaceUnico}
              className="btn btn-sm bg-sky-800 hover:bg-sky-900 text-white font-bold text-xs rounded-xl cursor-pointer"
            >
              Copiar enlace único
            </button>
            <button
              type="button"
              onClick={() => setVistaPrevia((p) => !p)}
              className="btn btn-sm bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 font-bold text-xs rounded-xl cursor-pointer"
            >
              {vistaPrevia ? "Ocultar vista" : "Ver tarjeta"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block font-bold mb-1">Título *</label>
            <input
              type="text"
              required
              value={form.titulo}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block font-bold mb-1">Subtítulo</label>
            <input
              type="text"
              value={form.subtitulo}
              onChange={(e) => setForm({ ...form, subtitulo: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block font-bold mb-1">Destinatarios</label>
            <input
              type="text"
              value={form.cursoDestino}
              onChange={(e) => setForm({ ...form, cursoDestino: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-bold mb-1">Fecha</label>
            <input
              type="date"
              value={form.fecha}
              onChange={(e) => setForm({ ...form, fecha: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block font-bold mb-1">Hora</label>
            <input
              type="time"
              value={form.hora}
              onChange={(e) => setForm({ ...form, hora: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block font-bold mb-1">Lugar</label>
            <input
              type="text"
              value={form.lugar}
              onChange={(e) => setForm({ ...form, lugar: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block font-bold mb-1">Link o Dirección Google Maps</label>
            <input
              type="text"
              value={form.ubicacionMaps}
              onChange={(e) => setForm({ ...form, ubicacionMaps: e.target.value })}
              placeholder="Pegá link de Maps o dirección"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-bold mb-1">Mensaje para las Familias</label>
            <textarea
              rows={4}
              value={form.mensaje}
              onChange={(e) => setForm({ ...form, mensaje: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block font-bold mb-1">
              Programa del Acto (un punto por línea)
            </label>
            <textarea
              rows={4}
              value={programaTexto}
              onChange={(e) => setProgramaTexto(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>
        </div>

        {mensaje && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
            {mensaje}
          </div>
        )}
        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
            {errorMsg}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={guardando}
            className="btn btn-sm bg-[#091936] hover:bg-[#102b57] text-white font-bold text-xs rounded-xl cursor-pointer"
          >
            {guardando ? "Guardando..." : "Guardar tarjeta"}
          </button>
        </div>
      </form>

      {vistaPrevia && (
        <div className="rounded-2xl overflow-hidden border border-slate-300 shadow-sm">
          <TarjetaInvitacionPublica invitacion={datosPreview} />
        </div>
      )}
    </div>
  );
}