"use client";

import { useState, useEffect } from "react";
import {
  construirMateriasPorAnio,
  extraerAnioDesdeCurso,
  guardarBoletinPorDni,
} from "@/services/boletinService";

export default function ModalCalificarNotas({
  abierto,
  onCerrar,
  boletin,
  onNotasGuardadas,
}) {
  const [materiasNotas, setMateriasNotas] = useState([]);
  const [aprobado, setAprobado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  const anioActual = extraerAnioDesdeCurso(
    boletin?.alumno?.cursoEtiqueta,
    boletin?.alumno?.curso
  );

  useEffect(() => {
    if (!abierto) return;
    setMensaje("");
    setError("");
    setAprobado(Boolean(boletin?.aprobado));

    const base =
      Array.isArray(boletin?.materias) && boletin.materias.length > 0
        ? boletin.materias
        : construirMateriasPorAnio(anioActual);

    setMateriasNotas(
      base.map((m, idx) => ({
        id: m.id || `mat_${anioActual}_${idx + 1}`,
        orden: String(idx + 1).padStart(2, "0"),
        espacioCurricular: m.espacioCurricular || `Materia ${idx + 1}`,
        primerCuatrimestre: m.primerCuatrimestre ?? m.c1?.calificacion ?? "",
        segundoCuatrimestre: m.segundoCuatrimestre ?? m.c2?.calificacion ?? "",
        integradorDiciembre: m.integradorDiciembre ?? "",
        integradorFebrero: m.integradorFebrero ?? "",
        finalizada: Boolean(m.finalizada),
        c1: {
          inasistencias: m.c1?.inasistencias || "",
          calificacion: m.primerCuatrimestre ?? m.c1?.calificacion ?? "",
          apoyo: m.c1?.apoyo || "",
          nivel: m.c1?.nivel || "",
        },
        c2: {
          inasistencias: m.c2?.inasistencias || "",
          calificacion: m.segundoCuatrimestre ?? m.c2?.calificacion ?? "",
          apoyo: m.c2?.apoyo || "",
          nivel: m.c2?.nivel || "",
        },
      }))
    );
  }, [abierto, boletin, anioActual]);

  if (!abierto) return null;

  const handleNotaChange = (id, campo, valor) => {
    setMateriasNotas((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const actualizada = { ...item, [campo]: valor };
        if (campo === "primerCuatrimestre") {
          actualizada.c1 = { ...actualizada.c1, calificacion: valor };
        }
        if (campo === "segundoCuatrimestre") {
          actualizada.c2 = { ...actualizada.c2, calificacion: valor };
        }
        return actualizada;
      })
    );
  };

  const handleGuardarNotas = async (e) => {
    e.preventDefault();
    setGuardando(true);
    setError("");
    setMensaje("");

    try {
      const dni = boletin?.alumno?.dni;
      if (!dni) {
        throw new Error("Primero ingresá un D.N.I. válido en el formulario.");
      }

      const boletinActualizado = await guardarBoletinPorDni(dni, {
        ...boletin,
        aprobado,
        materias: materiasNotas,
      });

      onNotasGuardadas(boletinActualizado);
      setMensaje("Notas guardadas correctamente en Firestore.");
      setTimeout(() => {
        onCerrar();
      }, 400);
    } catch (err) {
      setError(err.message || "No se pudieron guardar las notas.");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden text-slate-800">
        {/* Cabecera */}
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-900 bg-blue-100 px-2.5 py-0.5 rounded-full">
              Corregir / Cargar Calificaciones •{" "}
              {boletin?.alumno?.cursoEtiqueta || `${anioActual}° Año`}
            </span>
            <h3 className="text-base sm:text-lg font-black text-slate-900 mt-1">
              {boletin?.alumno?.apellidoNombre || "Alumno sin nombre"} — DNI{" "}
              {boletin?.alumno?.dni || "-"}
            </h3>
          </div>

          <button
            type="button"
            onClick={onCerrar}
            className="btn btn-sm btn-circle btn-ghost text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Tabla de notas */}
        <form onSubmit={handleGuardarNotas} className="flex-1 flex flex-col overflow-hidden">
          <div className="p-5 overflow-y-auto flex-1 space-y-3">
            {mensaje && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                {mensaje}
              </div>
            )}
            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                {error}
              </div>
            )}

            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-blue-950 text-white text-[11px]">
                    <th className="p-2.5 text-center w-10">#</th>
                    <th className="p-2.5 text-left">Asignatura</th>
                    <th className="p-2.5 text-center">1er Cuatrimestre</th>
                    <th className="p-2.5 text-center">2do Cuatrimestre</th>
                    <th className="p-2.5 text-center">Integrador Diciembre</th>
                    <th className="p-2.5 text-center">Integrador Febrero</th>
                  </tr>
                </thead>
                <tbody>
                  {materiasNotas.map((mat) => (
                    <tr
                      key={mat.id}
                      className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/70"
                    >
                      <td className="p-2 text-center font-mono font-bold text-slate-500">
                        {mat.orden}
                      </td>
                      <td className="p-2 font-bold text-slate-900">{mat.espacioCurricular}</td>
                      <td className="p-2 text-center">
                        <input
                          type="text"
                          value={mat.primerCuatrimestre}
                          onChange={(e) =>
                            handleNotaChange(mat.id, "primerCuatrimestre", e.target.value)
                          }
                          placeholder="-"
                          className="w-20 px-2 py-1.5 border border-slate-300 rounded-lg text-center font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <input
                          type="text"
                          value={mat.segundoCuatrimestre}
                          onChange={(e) =>
                            handleNotaChange(mat.id, "segundoCuatrimestre", e.target.value)
                          }
                          placeholder="-"
                          className="w-20 px-2 py-1.5 border border-slate-300 rounded-lg text-center font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <input
                          type="text"
                          value={mat.integradorDiciembre}
                          onChange={(e) =>
                            handleNotaChange(mat.id, "integradorDiciembre", e.target.value)
                          }
                          placeholder="-"
                          className="w-24 px-2 py-1.5 border border-slate-300 rounded-lg text-center font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <input
                          type="text"
                          value={mat.integradorFebrero}
                          onChange={(e) =>
                            handleNotaChange(mat.id, "integradorFebrero", e.target.value)
                          }
                          placeholder="-"
                          className="w-24 px-2 py-1.5 border border-slate-300 rounded-lg text-center font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pie */}
          <div className="px-5 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={aprobado}
                onChange={(e) => setAprobado(e.target.checked)}
                className="checkbox checkbox-xs rounded border-slate-400"
              />
              Aprobado
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onCerrar}
                className="btn btn-sm bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={guardando}
                className="btn btn-sm bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                {guardando ? "Guardando notas..." : "Guardar notas"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}