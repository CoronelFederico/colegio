// src/components/boletin/ModuloBoletinDigital.js
"use client";

import { useState, useEffect, useMemo } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  CURSOS_BOLETIN,
  BOLETIN_POR_DEFECTO,
  construirMateriasPorAnio,
  extraerAnioDesdeCurso,
  listarBoletinesCargados,
  obtenerBoletinPorDni,
  guardarBoletinPorDni,
  eliminarBoletinPorDni,
} from "@/services/boletinService";
import ModalCalificarNotas from "@/components/boletin/ModalCalificarNotas";
import BoletinVisualizacion from "@/components/boletin/BoletinVisualizacion";
import { generarBoletinPdf } from "@/services/boletinPdfService";

function normalizarDni(dni) {
  return String(dni || "").trim().replace(/\D/g, "");
}

export default function ModuloBoletinDigital() {
  const [dniInput, setDniInput] = useState("");
  const [buscandoDni, setBuscandoDni] = useState(false);
  const [boletin, setBoletin] = useState({
    ...BOLETIN_POR_DEFECTO,
    aprobado: false,
    materias: construirMateriasPorAnio(1),
  });

  const [aprobado, setAprobado] = useState(false);
  const [verBoletinEnPagina, setVerBoletinEnPagina] = useState(false);
  const [modalNotasAbierto, setModalNotasAbierto] = useState(false);
  const [guardandoDatos, setGuardandoDatos] = useState(false);
  const [eliminandoDni, setEliminandoDni] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [alumnos, setAlumnos] = useState([]);
  const [cursoFiltro, setCursoFiltro] = useState("TODOS");

  const refrescarAlumnos = async () => {
    try {
      const lista = await listarBoletinesCargados();
      setAlumnos(Array.isArray(lista) ? lista : []);
    } catch (err) {
      console.error("Error al cargar alumnos:", err);
    }
  };

  useEffect(() => {
    refrescarAlumnos();
  }, []);

  const buscarAlumnoPorDni = async (dniRaw) => {
    const dniLimpio = normalizarDni(dniRaw);
    if (!dniLimpio || dniLimpio.length < 6) {
      setBoletin((prev) => ({
        ...prev,
        alumno: { ...prev.alumno, dni: dniLimpio, apellidoNombre: "" },
      }));
      return;
    }

    setBuscandoDni(true);
    setErrorMsg("");
    try {
      const bol = await obtenerBoletinPorDni(dniLimpio);
      let nombreEncontrado = bol?.alumno?.apellidoNombre || "";
      let cursoEncontrado = bol?.alumno?.cursoEtiqueta || CURSOS_BOLETIN[0];
      let turnoEncontrado = bol?.alumno?.turno || "Mañana";

      if (!nombreEncontrado) {
        const snapBol = await getDocs(
          query(collection(db, "boletines_2026"), where("alumno.dni", "==", dniLimpio))
        );
        if (!snapBol.empty) {
          const dataBol = snapBol.docs[0].data() || {};
          nombreEncontrado = dataBol?.alumno?.apellidoNombre || "";
          cursoEncontrado = dataBol?.alumno?.cursoEtiqueta || cursoEncontrado;
          turnoEncontrado = dataBol?.alumno?.turno || turnoEncontrado;
        }
      }

      if (!nombreEncontrado) {
        for (const colNombre of ["alumnos", "usuarios"]) {
          const snap = await getDocs(
            query(collection(db, colNombre), where("dni", "==", dniLimpio))
          );
          if (!snap.empty) {
            const u = snap.docs[0].data() || {};
            nombreEncontrado =
              u.apellidoNombre ||
              [u.apellido, u.nombre].filter(Boolean).join(", ") ||
              u.nombreCompleto ||
              "";
            if (u.cursoEtiqueta) cursoEncontrado = u.cursoEtiqueta;
            if (u.turno) turnoEncontrado = u.turno;
            break;
          }
        }
      }

      const anio = extraerAnioDesdeCurso(cursoEncontrado);
      const materiasValidas =
        Array.isArray(bol?.materias) && bol.materias.length > 0
          ? bol.materias
          : construirMateriasPorAnio(anio);

      const estadoAprobado = Boolean(bol?.aprobado);
      setAprobado(estadoAprobado);

      setBoletin({
        ...bol,
        aprobado: estadoAprobado,
        alumno: {
          ...bol.alumno,
          dni: dniLimpio,
          apellidoNombre: nombreEncontrado,
          cursoEtiqueta: cursoEncontrado,
          turno: turnoEncontrado,
        },
        materias: materiasValidas,
      });
    } catch (err) {
      setErrorMsg("Error al buscar el alumno por DNI.");
    } finally {
      setBuscandoDni(false);
    }
  };

  const handleDniChange = (e) => {
    const valor = e.target.value;
    setDniInput(valor);
    const limpio = normalizarDni(valor);
    setBoletin((prev) => ({
      ...prev,
      alumno: { ...prev.alumno, dni: limpio },
    }));
    if (limpio.length >= 7) {
      buscarAlumnoPorDni(limpio);
    }
  };

  const handleCambiarCurso = (nuevaEtiqueta) => {
    const anio = extraerAnioDesdeCurso(nuevaEtiqueta);
    setBoletin((prev) => ({
      ...prev,
      alumno: {
        ...prev.alumno,
        cursoEtiqueta: nuevaEtiqueta,
      },
      materias: construirMateriasPorAnio(anio),
    }));
  };

  const handleGuardarAlumno = async (e) => {
    e.preventDefault();
    setGuardandoDatos(true);
    setMensaje("");
    setErrorMsg("");

    try {
      const guardado = await guardarBoletinPorDni(boletin.alumno?.dni, {
        ...boletin,
        aprobado,
      });
      setBoletin(guardado);
      setAprobado(Boolean(guardado?.aprobado));
      setMensaje("Datos guardados en Firestore.");
      await refrescarAlumnos();
    } catch (err) {
      setErrorMsg(err.message || "Error al guardar los datos.");
    } finally {
      setGuardandoDatos(false);
    }
  };

  const handleAbrirCalificar = () => {
    const dniLimpio = normalizarDni(boletin?.alumno?.dni || dniInput);
    if (!dniLimpio) {
      setErrorMsg("Ingresá un D.N.I. primero para abrir las notas.");
      return;
    }
    setErrorMsg("");
    setModalNotasAbierto(true);
  };

  const handleEliminarAlumno = async (al) => {
    const confirmar = window.confirm(
      `¿Seguro que querés eliminar a ${al.apellidoNombre || "este alumno"} (DNI ${al.dni})?`
    );
    if (!confirmar) return;

    setEliminandoDni(al.dni);
    setMensaje("");
    setErrorMsg("");

    try {
      await eliminarBoletinPorDni(al.dni);
      if (normalizarDni(boletin?.alumno?.dni) === normalizarDni(al.dni)) {
        setDniInput("");
        setAprobado(false);
        setBoletin({
          ...BOLETIN_POR_DEFECTO,
          aprobado: false,
          materias: construirMateriasPorAnio(1),
        });
      }
      setMensaje(`Se eliminó a ${al.apellidoNombre || `DNI ${al.dni}`}.`);
      await refrescarAlumnos();
    } catch (err) {
      setErrorMsg(err.message || "No se pudo eliminar el alumno.");
    } finally {
      setEliminandoDni("");
    }
  };

  const gruposPorCurso = useMemo(() => {
    const mapa = new Map();
    for (const al of alumnos) {
      const clave = al.cursoEtiqueta || CURSOS_BOLETIN[0];
      if (!mapa.has(clave)) mapa.set(clave, []);
      mapa.get(clave).push(al);
    }

    return CURSOS_BOLETIN
      .filter((c) => cursoFiltro === "TODOS" || c === cursoFiltro)
      .map((c) => ({
        curso: c,
        alumnos: (mapa.get(c) || []).sort((a, b) =>
          String(a.apellidoNombre || "").localeCompare(String(b.apellidoNombre || ""))
        ),
      }));
  }, [alumnos, cursoFiltro]);

  return (
    <div className="space-y-6 text-slate-800">
      {/* FORMULARIO: DNI -> NOMBRE AUTOMÁTICO + APROBADO + VISUALIZAR + GENERAR PDF */}
      <form
        onSubmit={handleGuardarAlumno}
        className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4 print:hidden"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-900 bg-blue-50 px-2.5 py-1 rounded-full">
              Boletín Digital 2026
            </span>
            <h3 className="text-lg font-black text-slate-900 mt-1">
              Calificación por D.N.I.
            </h3>
          </div>

          <button
            type="button"
            onClick={handleAbrirCalificar}
            className="btn btn-sm bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs rounded-xl cursor-pointer"
          >
            Calificar / Corregir notas
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">D.N.I. del Alumno *</label>
            <input
              type="text"
              required
              value={dniInput || boletin.alumno?.dni || ""}
              onChange={handleDniChange}
              onBlur={() => buscarAlumnoPorDni(dniInput || boletin.alumno?.dni)}
              placeholder="Ej: 52510840"
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Nombre del Alumno</label>
            <input
              type="text"
              value={
                buscandoDni ? "Buscando alumno..." : boletin.alumno?.apellidoNombre || ""
              }
              onChange={(e) =>
                setBoletin((prev) => ({
                  ...prev,
                  alumno: { ...prev.alumno, apellidoNombre: e.target.value },
                }))
              }
              placeholder="Sale automáticamente al ingresar el DNI"
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm font-bold text-slate-900 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Curso</label>
            <select
              value={boletin.alumno?.cursoEtiqueta || CURSOS_BOLETIN[0]}
              onChange={(e) => handleCambiarCurso(e.target.value)}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 bg-white"
            >
              {CURSOS_BOLETIN.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-800 border-b border-slate-200">
                <th className="p-2 text-left">Asignatura</th>
                <th className="p-2 text-center">1er Cuat.</th>
                <th className="p-2 text-center">2do Cuat.</th>
                <th className="p-2 text-center">Int. Diciembre</th>
                <th className="p-2 text-center">Int. Febrero</th>
              </tr>
            </thead>
            <tbody>
              {(boletin.materias || []).map((m, idx) => (
                <tr key={m.id || idx} className="border-b border-slate-100 last:border-b-0">
                  <td className="p-2 font-semibold text-slate-900">{m.espacioCurricular}</td>
                  <td className="p-2 text-center font-bold">{m.primerCuatrimestre || "-"}</td>
                  <td className="p-2 text-center font-bold">{m.segundoCuatrimestre || "-"}</td>
                  <td className="p-2 text-center font-bold">{m.integradorDiciembre || "-"}</td>
                  <td className="p-2 text-center font-bold">{m.integradorFebrero || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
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

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={aprobado}
              onChange={(e) => setAprobado(e.target.checked)}
              className="checkbox checkbox-xs rounded border-slate-400"
            />
            Aprobado
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setVerBoletinEnPagina((prev) => !prev)}
              className="btn btn-sm bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 font-bold text-xs rounded-xl cursor-pointer"
            >
              {verBoletinEnPagina ? "Ocultar boletín" : "Visualizar boletín"}
            </button>

           {aprobado && (
  <button
    type="button"
    onClick={() => generarBoletinPdf(boletin, aprobado)}
    className="btn btn-sm bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl cursor-pointer"
  >
    Generar PDF
  </button>
)}

            <button
              type="submit"
              disabled={guardandoDatos}
              className="btn btn-sm bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl cursor-pointer"
            >
              {guardandoDatos ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </div>
      </form>

      {/* VISUALIZACIÓN DEL BOLETÍN EN LA PÁGINA (3 HOJAS OFICIALES) */}
      {verBoletinEnPagina && (
        <BoletinVisualizacion
          boletin={boletin}
          aprobado={aprobado}
          onCerrar={() => setVerBoletinEnPagina(false)}
        />
      )}

      {/* ALUMNOS POR CURSO */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4 print:hidden">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h4 className="text-sm font-black text-slate-900 uppercase">
            Alumnos por Curso
          </h4>
          <select
            value={cursoFiltro}
            onChange={(e) => setCursoFiltro(e.target.value)}
            className="w-full sm:w-80 px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 bg-white"
          >
            <option value="TODOS">Todos los cursos</option>
            {CURSOS_BOLETIN.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-4">
          {gruposPorCurso.map((g) => (
            <div key={g.curso} className="border border-slate-200 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-blue-950">{g.curso}</span>
                <span className="text-[11px] text-slate-500 font-semibold">
                  {g.alumnos.length} {g.alumnos.length === 1 ? "alumno" : "alumnos"}
                </span>
              </div>

              {g.alumnos.length === 0 ? (
                <p className="text-xs text-slate-400">Sin alumnos en este curso.</p>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {g.alumnos.map((al) => (
                    <div
                      key={al.dni}
                      className="py-2 flex items-center justify-between gap-2"
                    >
                      <div>
                        <span className="font-bold text-slate-900">{al.apellidoNombre}</span>
                        <span className="ml-2 font-mono text-[11px] text-slate-500">
                          DNI {al.dni}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            setDniInput(al.dni);
                            await buscarAlumnoPorDni(al.dni);
                            setModalNotasAbierto(true);
                          }}
                          className="btn btn-xs bg-blue-900 hover:bg-blue-800 text-white border-0 rounded-lg font-bold cursor-pointer"
                        >
                          Corregir notas
                        </button>

                        <button
                          type="button"
                          disabled={eliminandoDni === al.dni}
                          onClick={() => handleEliminarAlumno(al)}
                          className="btn btn-xs bg-red-600 hover:bg-red-700 text-white border-0 rounded-lg font-bold cursor-pointer"
                        >
                          {eliminandoDni === al.dni ? "Eliminando..." : "Eliminar"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* MODAL PARA CALIFICAR / CORREGIR NOTAS */}
      <ModalCalificarNotas
        abierto={modalNotasAbierto}
        onCerrar={() => setModalNotasAbierto(false)}
        boletin={boletin}
        onNotasGuardadas={async (actualizado) => {
          setBoletin(actualizado);
          setAprobado(Boolean(actualizado?.aprobado));
          setMensaje("Notas actualizadas en Firestore.");
          await refrescarAlumnos();
        }}
      />
    </div>
  );
}