// src/components/boletin/ModalCrudMaterias.jsx
"use client";

import { useState, useEffect } from "react";
import {
  construirMateriasPorAnio,
  extraerAnioDesdeCurso,
  guardarBoletinPorDni,
} from "@/services/boletinService";

export default function ModalCrudMaterias({
  abierto,
  onCerrar,
  boletin,
  onGuardarMaterias,
}) {
  const [filas, setFilas] = useState([]);
  const [nuevaAsignatura, setNuevaAsignatura] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [error, setError] = useState("");

  const anioActual = extraerAnioDesdeCurso(
    boletin?.alumno?.cursoEtiqueta,
    boletin?.alumno?.curso
  );

  useEffect(() => {
    if (!abierto) return;
    setAviso("");
    setError("");
    const base =
      Array.isArray(boletin?.materias) && boletin.materias.length > 0
        ? boletin.materias
        : construirMateriasPorAnio(anioActual);

    setFilas(
      base.map((m, idx) => ({
        ...m,
        id: m.id || `mat_${anioActual}_${idx + 1}`,
        orden: String(idx + 1).padStart(2, "0"),
        espacioCurricular: m.espacioCurricular || "",
        primerCuatrimestre: m.primerCuatrimestre ?? m.c1?.calificacion ?? "",
        segundoCuatrimestre: m.segundoCuatrimestre ?? m.c2?.calificacion ?? "",
        integradorDiciembre: m.integradorDiciembre ?? "",
        integradorFebrero: m.integradorFebrero ?? "",
        finalizada: Boolean(m.finalizada),
        editando: false,
      }))
    );
  }, [abierto, boletin, anioActual]);

  if (!abierto) return null;

  const handleCargarPlanillaAnio = () => {
    const planilla = construirMateriasPorAnio(anioActual);
    setFilas(planilla);
    setAviso(`Se cargaron las ${planilla.length} asignaturas de ${anioActual}° año.`);
  };

  const handleAgregarAsignatura = (e) => {
    e.preventDefault();
    const nombre = nuevaAsignatura.trim();
    if (!nombre) return;

    const nuevaFila = {
      id: `mat_custom_${Date.now()}`,
      orden: String(filas.length + 1).padStart(2, "0"),
      espacioCurricular: nombre,
      primerCuatrimestre: "",
      segundoCuatrimestre: "",
      integradorDiciembre: "",
      integradorFebrero: "",
      finalizada: false,
      editando: true,
      c1: { inasistencias: "", calificacion: "", apoyo: "", nivel: "" },
      c2: { inasistencias: "", calificacion: "", apoyo: "", nivel: "" },
    };

    setFilas((prev) => [...prev, nuevaFila]);
    setNuevaAsignatura("");
  };

  const handleCampoChange = (id, campo, valor) => {
    setFilas((prev) =>
      prev.map((fila) => {
        if (fila.id !== id || fila.finalizada) return fila;
        return { ...fila, [campo]: valor };
      })
    );
  };

  const handleToggleEditar = (id) => {
    setFilas((prev) =>
      prev.map((fila) => {
        if (fila.id !== id || fila.finalizada) return fila;
        return { ...fila, editando: !fila.editando };
      })
    );
  };

  const handleActualizarFila = async (fila) => {
    setError("");
    setAviso("");
    setGuardando(true);
    try {
      const actualizadas = filas.map((f, idx) => ({
        ...f,
        orden: String(idx + 1).padStart(2, "0"),
        editando: f.id === fila.id ? false : f.editando,
      }));
      setFilas(actualizadas);
      onGuardarMaterias(actualizadas);

      if (boletin?.alumno?.dni) {
        await guardarBoletinPorDni(boletin.alumno.dni, {
          ...boletin,
          materias: actualizadas,
        });
      }
      setAviso(`Asignatura "${fila.espacioCurricular || "Sin nombre"}" actualizada.`);
    } catch (err) {
      setError(err.message || "Error al actualizar la asignatura.");
    } finally {
      setGuardando(false);
    }
  };

  const handleFinalizarFila = async (id) => {
    setError("");
    setAviso("");
    setGuardando(true);
    try {
      const actualizadas = filas.map((f, idx) => {
        if (f.id !== id) return { ...f, orden: String(idx + 1).padStart(2, "0") };
        const nuevoEstadoFinalizada = !f.finalizada;
        return {
          ...f,
          orden: String(idx + 1).padStart(2, "0"),
          finalizada: nuevoEstadoFinalizada,
          editando: false,
        };
      });

      setFilas(actualizadas);
      onGuardarMaterias(actualizadas);

      if (boletin?.alumno?.dni) {
        await guardarBoletinPorDni(boletin.alumno.dni, {
          ...boletin,
          materias: actualizadas,
        });
      }

      const objetivo = actualizadas.find((f) => f.id === id);
      setAviso(
        objetivo?.finalizada
          ? `"${objetivo.espacioCurricular}" marcada como FINALIZADA.`
          : `"${objetivo?.espacioCurricular}" reabierta para edición.`
      );
    } catch (err) {
      setError(err.message || "Error al cambiar estado de finalización.");
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminarFila = (id) => {
    const filtradas = filas
      .filter((f) => f.id !== id)
      .map((f, idx) => ({ ...f, orden: String(idx + 1).padStart(2, "0") }));
    setFilas(filtradas);
  };

  const handleGuardarTodoYcerrar = async () => {
    setError("");
    setGuardando(true);
    try {
      const normalizadas = filas.map((f, idx) => ({
        ...f,
        orden: String(idx + 1).padStart(2, "0"),
        editando: false,
      }));
      onGuardarMaterias(normalizadas);

      if (boletin?.alumno?.dni) {
        await guardarBoletinPorDni(boletin.alumno.dni, {
          ...boletin,
          materias: normalizadas,
        });
      }
      onCerrar();
    } catch (err) {
      setError(err.message || "No se pudieron guardar las materias.");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden text-slate-800">
        {/* Cabecera del Modal */}
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-900 bg-blue-100 px-2.5 py-0.5 rounded-full">
              CRUD de Asignaturas • {boletin?.alumno?.cursoEtiqueta || `${anioActual}° Año`}
            </span>
            <h3 className="text-base sm:text-lg font-black text-slate-900 mt-1">
              Materias y Calificaciones — {boletin?.alumno?.apellidoNombre || "Alumno"}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCargarPlanillaAnio}
              className="btn btn-xs bg-slate-200 hover:bg-slate-300 text-slate-800 border-0 rounded-xl font-bold cursor-pointer"
            >
              Cargar materias de {anioActual}° año
            </button>
            <button
              type="button"
              onClick={onCerrar}
              className="btn btn-sm btn-circle btn-ghost text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Barra para agregar asignatura */}
        <form
          onSubmit={handleAgregarAsignatura}
          className="px-5 py-3 border-b border-slate-200 bg-white flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            value={nuevaAsignatura}
            onChange={(e) => setNuevaAsignatura(e.target.value)}
            placeholder="Agregar nueva asignatura manualmente..."
            className="flex-1 px-3.5 py-2 border border-slate-300 rounded-xl text-xs text-slate-900"
          />
          <button
            type="submit"
            className="btn btn-sm bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl cursor-pointer"
          >
            + Agregar asignatura
          </button>
        </form>

        {/* Mensajes */}
        {(aviso || error) && (
          <div className="px-5 pt-3">
            {aviso && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                {aviso}
              </div>
            )}
            {error && (
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                {error}
              </div>
            )}
          </div>
        )}

        {/* Tabla CRUD */}
        <div className="p-5 overflow-y-auto flex-1">
          <div className="overflow-x-auto border border-slate-200 rounded-2xl">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-blue-950 text-white text-[11px]">
                  <th className="p-2.5 text-center w-10">#</th>
                  <th className="p-2.5 text-left min-w-48">Asignatura</th>
                  <th className="p-2.5 text-center">1er Cuatrimestre</th>
                  <th className="p-2.5 text-center">2do Cuatrimestre</th>
                  <th className="p-2.5 text-center">Integrador Diciembre</th>
                  <th className="p-2.5 text-center">Integrador Febrero</th>
                  <th className="p-2.5 text-center">Estado</th>
                  <th className="p-2.5 text-center min-w-52">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filas.map((fila) => {
                  const bloqueada = Boolean(fila.finalizada);
                  const puedeEscribir = fila.editando && !bloqueada;

                  return (
                    <tr
                      key={fila.id}
                      className={`border-b border-slate-100 last:border-b-0 ${
                        bloqueada ? "bg-slate-100/80" : "bg-white hover:bg-slate-50/70"
                      }`}
                    >
                      <td className="p-2 text-center font-mono font-bold text-slate-500">
                        {fila.orden}
                      </td>

                      <td className="p-2">
                        <input
                          type="text"
                          disabled={!puedeEscribir}
                          value={fila.espacioCurricular}
                          onChange={(e) =>
                            handleCampoChange(fila.id, "espacioCurricular", e.target.value)
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 disabled:bg-transparent disabled:border-transparent"
                        />
                      </td>

                      <td className="p-2 text-center">
                        <input
                          type="text"
                          disabled={!puedeEscribir}
                          value={fila.primerCuatrimestre}
                          onChange={(e) =>
                            handleCampoChange(fila.id, "primerCuatrimestre", e.target.value)
                          }
                          placeholder="-"
                          className="w-20 px-2 py-1.5 border border-slate-300 rounded-lg text-xs text-center font-bold disabled:bg-slate-50 disabled:text-slate-600"
                        />
                      </td>

                      <td className="p-2 text-center">
                        <input
                          type="text"
                          disabled={!puedeEscribir}
                          value={fila.segundoCuatrimestre}
                          onChange={(e) =>
                            handleCampoChange(fila.id, "segundoCuatrimestre", e.target.value)
                          }
                          placeholder="-"
                          className="w-20 px-2 py-1.5 border border-slate-300 rounded-lg text-xs text-center font-bold disabled:bg-slate-50 disabled:text-slate-600"
                        />
                      </td>

                      <td className="p-2 text-center">
                        <input
                          type="text"
                          disabled={!puedeEscribir}
                          value={fila.integradorDiciembre}
                          onChange={(e) =>
                            handleCampoChange(fila.id, "integradorDiciembre", e.target.value)
                          }
                          placeholder="-"
                          className="w-24 px-2 py-1.5 border border-slate-300 rounded-lg text-xs text-center font-bold disabled:bg-slate-50 disabled:text-slate-600"
                        />
                      </td>

                      <td className="p-2 text-center">
                        <input
                          type="text"
                          disabled={!puedeEscribir}
                          value={fila.integradorFebrero}
                          onChange={(e) =>
                            handleCampoChange(fila.id, "integradorFebrero", e.target.value)
                          }
                          placeholder="-"
                          className="w-24 px-2 py-1.5 border border-slate-300 rounded-lg text-xs text-center font-bold disabled:bg-slate-50 disabled:text-slate-600"
                        />
                      </td>

                      <td className="p-2 text-center">
                        {bloqueada ? (
                          <span className="px-2 py-0.5 rounded-full bg-slate-800 text-white font-bold text-[10px]">
                            Finalizada
                          </span>
                        ) : fila.editando ? (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[10px]">
                            Editando
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-900 font-bold text-[10px]">
                            Activa
                          </span>
                        )}
                      </td>

                      <td className="p-2 text-center">
                        <div className="inline-flex flex-wrap items-center justify-center gap-1">
                          <button
                            type="button"
                            disabled={bloqueada}
                            onClick={() => handleToggleEditar(fila.id)}
                            className="btn btn-xs bg-slate-100 hover:bg-slate-200 text-slate-800 border-0 rounded-lg disabled:opacity-40 cursor-pointer"
                          >
                            {fila.editando ? "Cancelar" : "Editar"}
                          </button>

                          <button
                            type="button"
                            disabled={bloqueada || guardando}
                            onClick={() => handleActualizarFila(fila)}
                            className="btn btn-xs bg-blue-900 hover:bg-blue-800 text-white border-0 rounded-lg disabled:opacity-40 cursor-pointer"
                          >
                            Actualizar
                          </button>

                          <button
                            type="button"
                            disabled={guardando}
                            onClick={() => handleFinalizarFila(fila.id)}
                            className={`btn btn-xs border-0 rounded-lg font-bold cursor-pointer ${
                              bloqueada
                                ? "bg-amber-600 hover:bg-amber-700 text-white"
                                : "bg-emerald-700 hover:bg-emerald-800 text-white"
                            }`}
                          >
                            {bloqueada ? "Reabrir" : "Finalizar"}
                          </button>

                          {!bloqueada && (
                            <button
                              type="button"
                              onClick={() => handleEliminarFila(fila.id)}
                              title="Quitar fila"
                              className="btn btn-xs bg-red-50 hover:bg-red-100 text-red-700 border-0 rounded-lg cursor-pointer"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pie del Modal */}
        <div className="px-5 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCerrar}
            className="btn btn-sm bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold cursor-pointer"
          >
            Cerrar
          </button>
          <button
            type="button"
            disabled={guardando}
            onClick={handleGuardarTodoYcerrar}
            className="btn btn-sm bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-xs font-bold cursor-pointer"
          >
            {guardando ? "Guardando..." : "Guardar cambios y aplicar al boletín"}
          </button>
        </div>
      </div>
    </div>
  );
}