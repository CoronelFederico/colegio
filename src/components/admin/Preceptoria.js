// src/components/preceptoria/ModuloPreceptoria.jsx
"use client";

import { useState, useEffect } from "react";
import {
  obtenerAlumnosCurso,
  obtenerAsistenciaFecha,
  guardarAsistenciaDiaria,
  registrarNovedadAlumno,
  listarNovedades,
  darAltaPreceptor,
  listarPreceptores,
} from "@/services/preceptoriaService";
import { obtenerBoletinPorDni } from "@/services/boletinService";
import FormularioBoletin from "@/components/boletin/FormularioBoletin";
import BoletinDigital from "@/components/boletin/BoletinDigital";
import ModuloBoletinDigital from "@/components/boletin/ModuloBoletinDigital";


const ESTADOS_ASISTENCIA = [
  { codigo: "P", etiqueta: "Presente", peso: 0 },
  { codigo: "A", etiqueta: "Ausente", peso: 1 },
  { codigo: "T", etiqueta: "Tarde (1/4)", peso: 0.25 },
  { codigo: "J", etiqueta: "Justificada", peso: 1 },
];

export default function ModuloPreceptoria({
  usuario = {},
  rol = "",
  preceptoresList = [],
  onPreceptorCreado,
}) {
  const [rolActual, setRolActual] = useState(
    String(rol || usuario?.rol || "").trim().toLowerCase()
  );

  useEffect(() => {
    const rolDesdeProps = String(rol || usuario?.rol || "").trim().toLowerCase();
    if (rolDesdeProps) {
      setRolActual(rolDesdeProps);
      return;
    }
    try {
      const rolStorage = String(localStorage.getItem("rol") || "").trim().toLowerCase();
      if (rolStorage) {
        setRolActual(rolStorage);
        return;
      }
      const sesionRaw = localStorage.getItem("usuario_sesion");
      if (sesionRaw) {
        const sesion = JSON.parse(sesionRaw);
        setRolActual(String(sesion?.rol || "").trim().toLowerCase());
      }
    } catch (e) {
      console.error("Error al leer rol de sesión:", e);
    }
  }, [rol, usuario]);

  const esAdmin = rolActual === "admin";

  const [pestana, setPestana] = useState("asistencia"); // "asistencia" | "novedades" | "boletin" | "preceptores"
  const [lista, setLista] = useState(Array.isArray(preceptoresList) ? preceptoresList : []);

  // Filtros de curso
  const [fecha, setFecha] = useState(() => new Date().toISOString().slice(0, 10));
  const [curso, setCurso] = useState("1");
  const [division, setDivision] = useState("a");
  const [turno, setTurno] = useState("Mañana");
  const [cuatrimestre, setCuatrimestre] = useState("c1");
  const [actualizarBoletin, setActualizarBoletin] = useState(false);

  // Estado asistencia
  const [filasAsistencia, setFilasAsistencia] = useState([]);
  const [cargandoAsistencia, setCargandoAsistencia] = useState(false);
  const [guardandoAsistencia, setGuardandoAsistencia] = useState(false);
  const [msgAsistencia, setMsgAsistencia] = useState("");
  const [errAsistencia, setErrAsistencia] = useState("");

  // Estado novedades
  const [dniNovedad, setDniNovedad] = useState("");
  const [tipoNovedad, setTipoNovedad] = useState("Seguimiento");
  const [detalleNovedad, setDetalleNovedad] = useState("");
  const [novedades, setNovedades] = useState([]);
  const [guardandoNovedad, setGuardandoNovedad] = useState(false);
  const [msgNovedad, setMsgNovedad] = useState("");

  // Estado boletín integrado
  const [boletinActual, setBoletinActual] = useState(null);
  const [mostrarVistaPrevia, setMostrarVistaPrevia] = useState(true);

  // Estados del formulario de alta de preceptor (solo admin)
  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [dni, setDni] = useState("");
  const [email, setEmail] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState("");
  const [exitoForm, setExitoForm] = useState("");

  const cargarGrillaAsistencia = async () => {
    setCargandoAsistencia(true);
    setErrAsistencia("");
    setMsgAsistencia("");
    try {
      const [alumnos, guardada] = await Promise.all([
        obtenerAlumnosCurso(curso, division),
        obtenerAsistenciaFecha(fecha, curso, division),
      ]);

      const mapaGuardado = new Map(
        (guardada?.registros || []).map((r) => [String(r.dni), r])
      );

      const grilla = alumnos.map((al) => {
        const prev = mapaGuardado.get(String(al.dni));
        return {
          dni: al.dni,
          apellidoNombre: al.apellidoNombre,
          estado: prev?.estado || "P",
          peso: prev?.peso ?? 0,
          observacion: prev?.observacion || "",
        };
      });

      setFilasAsistencia(grilla);
    } catch (e) {
      setErrAsistencia("Error al cargar alumnos/asistencia desde Firebase.");
    } finally {
      setCargandoAsistencia(false);
    }
  };

  useEffect(() => {
    cargarGrillaAsistencia();
  }, [fecha, curso, division]);

  useEffect(() => {
    if (pestana === "novedades") {
      listarNovedades().then(setNovedades).catch(console.error);
    }
  }, [pestana]);

  useEffect(() => {
    if (Array.isArray(preceptoresList) && preceptoresList.length > 0) {
      setLista(preceptoresList);
    } else if (esAdmin) {
      listarPreceptores().then(setLista).catch(console.error);
    }
  }, [preceptoresList, esAdmin]);

  const cambiarEstadoAlumno = (dniVal, codigoEstado) => {
    const config =
      ESTADOS_ASISTENCIA.find((e) => e.codigo === codigoEstado) || ESTADOS_ASISTENCIA[0];
    setFilasAsistencia((prev) =>
      prev.map((fila) =>
        fila.dni === dniVal ? { ...fila, estado: config.codigo, peso: config.peso } : fila
      )
    );
  };

  const cambiarObservacionAlumno = (dniVal, valor) => {
    setFilasAsistencia((prev) =>
      prev.map((fila) => (fila.dni === dniVal ? { ...fila, observacion: valor } : fila))
    );
  };

  const handleGuardarAsistencia = async (e) => {
    e.preventDefault();
    setGuardandoAsistencia(true);
    setErrAsistencia("");
    setMsgAsistencia("");
    try {
      await guardarAsistenciaDiaria({
        fecha,
        curso,
        division,
        turno,
        cuatrimestre,
        registros: filasAsistencia,
        preceptor: usuario,
        actualizarBoletin,
      });
      setMsgAsistencia(`Asistencia guardada para ${curso}° "${division}" (${fecha}).`);
    } catch (e) {
      setErrAsistencia(e.message || "Error al guardar asistencia.");
    } finally {
      setGuardandoAsistencia(false);
    }
  };

  const handleCrearNovedad = async (e) => {
    e.preventDefault();
    setGuardandoNovedad(true);
    setMsgNovedad("");
    try {
      const alumnoMatch = filasAsistencia.find((a) => a.dni === dniNovedad.trim());
      await registrarNovedadAlumno({
        dni: dniNovedad,
        apellidoNombre: alumnoMatch?.apellidoNombre || "",
        curso,
        division,
        tipo: tipoNovedad,
        detalle: detalleNovedad,
        preceptor: usuario,
      });
      setDetalleNovedad("");
      setMsgNovedad("Novedad registrada en Firebase.");
      const listaActualizada = await listarNovedades();
      setNovedades(listaActualizada);
    } catch (e) {
      setMsgNovedad(`⚠️ ${e.message}`);
    } finally {
      setGuardandoNovedad(false);
    }
  };

  const abrirBoletinAlumno = async (dniAlumno) => {
    setPestana("boletin");
    const data = await obtenerBoletinPorDni(dniAlumno);
    setBoletinActual(data);
  };

  const abrirModalAlta = () => {
    if (!esAdmin) return;
    setErrorForm("");
    setExitoForm("");
    const modal = document.getElementById("alta_preceptor_modal");
    if (modal) modal.showModal();
  };

  const cerrarModalAlta = () => {
    const modal = document.getElementById("alta_preceptor_modal");
    if (modal) modal.close();
    setErrorForm("");
    setExitoForm("");
  };

  const handleCrearCuenta = async (e) => {
    e.preventDefault();
    if (!esAdmin) {
      setErrorForm("Solo el rol administrador puede dar de alta cuentas de preceptor.");
      return;
    }

    setGuardando(true);
    setErrorForm("");
    setExitoForm("");

    try {
      const creado = await darAltaPreceptor({ nombre, apellido, dni, email });
      const actualizada = [...lista, creado].sort((a, b) =>
        String(a.apellido || "").localeCompare(String(b.apellido || ""))
      );
      setLista(actualizada);
      if (onPreceptorCreado) onPreceptorCreado(creado, actualizada);

      setExitoForm(
        `Cuenta creada para ${creado.apellido}, ${creado.nombre} (DNI: ${creado.dni}). Clave inicial: su DNI con cambio obligatorio al ingresar.`
      );
      setNombre("");
      setApellido("");
      setDni("");
      setEmail("");
    } catch (error) {
      setErrorForm(error.message || "No se pudo crear la cuenta del preceptor.");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="space-y-6 text-slate-800">
      {/* Encabezado del Módulo */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
            Preceptoría • Ciclo Lectivo 2026
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-2">
            Gestión de Cursos, Asistencia y Trayectorias
          </h2>
          <p className="text-xs text-slate-500">
            Colegio Prov. Presbítero &quot;Virgilio Carlos Ferreyra&quot;
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPestana("asistencia")}
            className={`btn btn-sm rounded-xl font-bold ${
              pestana === "asistencia"
                ? "bg-blue-900 text-white"
                : "btn-ghost bg-slate-100 text-slate-700"
            }`}
          >
            Asistencia Diaria
          </button>
          <button
            type="button"
            onClick={() => setPestana("novedades")}
            className={`btn btn-sm rounded-xl font-bold ${
              pestana === "novedades"
                ? "bg-blue-900 text-white"
                : "btn-ghost bg-slate-100 text-slate-700"
            }`}
          >
            Novedades
          </button>
          <button
            type="button"
            onClick={() => setPestana("boletin")}
            className={`btn btn-sm rounded-xl font-bold ${
              pestana === "boletin"
                ? "bg-blue-900 text-white"
                : "btn-ghost bg-slate-100 text-slate-700"
            }`}
          >
            Boletín Digital
          </button>

          {esAdmin && (
            <>
              <button
                type="button"
                onClick={() => setPestana("preceptores")}
                className={`btn btn-sm rounded-xl font-bold ${
                  pestana === "preceptores"
                    ? "bg-blue-900 text-white"
                    : "btn-ghost bg-slate-100 text-slate-700"
                }`}
              >
                Preceptores ({lista.length})
              </button>
              <button
                type="button"
                onClick={abrirModalAlta}
                className="btn btn-sm bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl cursor-pointer"
              >
                + Dar alta preceptor
              </button>
            </>
          )}
        </div>
      </div>

      {/* PESTAÑA 1: ASISTENCIA DIARIA */}
      {pestana === "asistencia" && (
        <form
          onSubmit={handleGuardarAsistencia}
          className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm space-y-5"
        >
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Fecha</label>
              <input
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Curso</label>
              <input
                type="text"
                value={curso}
                onChange={(e) => setCurso(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">División</label>
              <input
                type="text"
                value={division}
                onChange={(e) => setDivision(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Turno</label>
              <select
                value={turno}
                onChange={(e) => setTurno(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900 bg-white"
              >
                <option value="Mañana">Mañana</option>
                <option value="Tarde">Tarde</option>
                <option value="Noche">Noche</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Cuatrimestre</label>
              <select
                value={cuatrimestre}
                onChange={(e) => setCuatrimestre(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900 bg-white"
              >
                <option value="c1">1er Cuatrimestre</option>
                <option value="c2">2do Cuatrimestre</option>
              </select>
            </div>
          </div>

          {msgAsistencia && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
              ✅ {msgAsistencia}
            </div>
          )}
          {errAsistencia && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              ⚠️ {errAsistencia}
            </div>
          )}

          {cargandoAsistencia ? (
            <p className="text-xs text-slate-500 py-6 text-center">Cargando alumnos del curso...</p>
          ) : filasAsistencia.length === 0 ? (
            <div className="p-6 text-center bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 space-y-2">
              <p className="font-bold">
                No hay alumnos cargados aún para {curso}° &quot;{division}&quot; en boletines_2026.
              </p>
              <p>
                Podés cargar un alumno desde la pestaña <strong>Boletín Digital</strong> y aparecerá acá automáticamente.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 border-b border-slate-200">
                    <th className="p-2.5 text-left">D.N.I.</th>
                    <th className="p-2.5 text-left">APELLIDO/S Y NOMBRE/S</th>
                    <th className="p-2.5 text-center">ESTADO</th>
                    <th className="p-2.5 text-left">OBSERVACIÓN</th>
                    <th className="p-2.5 text-center">BOLETÍN</th>
                  </tr>
                </thead>
                <tbody>
                  {filasAsistencia.map((fila) => (
                    <tr key={fila.dni} className="border-b border-slate-100 last:border-b-0">
                      <td className="p-2.5 font-mono">{fila.dni}</td>
                      <td className="p-2.5 font-semibold text-slate-900">{fila.apellidoNombre}</td>
                      <td className="p-2.5 text-center">
                        <div className="inline-flex gap-1">
                          {ESTADOS_ASISTENCIA.map((est) => (
                            <button
                              key={est.codigo}
                              type="button"
                              onClick={() => cambiarEstadoAlumno(fila.dni, est.codigo)}
                              title={est.etiqueta}
                              className={`px-2.5 py-1 rounded-lg font-bold text-[11px] cursor-pointer ${
                                fila.estado === est.codigo
                                  ? "bg-blue-900 text-white"
                                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                              }`}
                            >
                              {est.codigo}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="p-2.5">
                        <input
                          type="text"
                          value={fila.observacion}
                          onChange={(e) => cambiarObservacionAlumno(fila.dni, e.target.value)}
                          placeholder="Motivo / nota..."
                          className="w-full px-2.5 py-1 border border-slate-300 rounded-lg text-xs text-slate-900"
                        />
                      </td>
                      <td className="p-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => abrirBoletinAlumno(fila.dni)}
                          className="btn btn-xs bg-slate-100 hover:bg-slate-200 text-slate-800 border-0 rounded-lg"
                        >
                          Ver / Editar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={actualizarBoletin}
                onChange={(e) => setActualizarBoletin(e.target.checked)}
                className="checkbox checkbox-xs rounded border-slate-300"
              />
              Sumar inasistencias automáticamente al Promedio Cuatrimestral (Orden 14) en el boletín
            </label>

            <button
              type="submit"
              disabled={guardandoAsistencia}
              className="btn bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs uppercase tracking-wider px-6 rounded-xl"
            >
              {guardandoAsistencia ? "Guardando..." : "Guardar Asistencia"}
            </button>
          </div>
        </form>
      )}

      {/* PESTAÑA 2: NOVEDADES Y TRAYECTORIAS */}
      {pestana === "novedades" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleCrearNovedad}
            className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm space-y-4 text-xs"
          >
            <h3 className="text-sm font-black text-slate-900 uppercase">
              Registrar Novedad del Alumno
            </h3>

            <div>
              <label className="block font-bold text-slate-700 mb-1">D.N.I. del Alumno *</label>
              <input
                type="text"
                required
                value={dniNovedad}
                onChange={(e) => setDniNovedad(e.target.value)}
                placeholder="Ej: 52510840"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Tipo de Registro</label>
              <select
                value={tipoNovedad}
                onChange={(e) => setTipoNovedad(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900 bg-white"
              >
                <option value="Seguimiento">Seguimiento de Trayectoria</option>
                <option value="Inasistencia / Familia">Contacto con Familia / Inasistencias</option>
                <option value="Convivencia">Convivencia Escolar</option>
                <option value="Citación">Citación a Tutor/a</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Detalle *</label>
              <textarea
                rows="4"
                required
                value={detalleNovedad}
                onChange={(e) => setDetalleNovedad(e.target.value)}
                placeholder="Escribí la observación pedagógica o administrativa..."
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900 resize-none"
              />
            </div>

            {msgNovedad && (
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs font-semibold text-blue-900">
                {msgNovedad}
              </div>
            )}

            <button
              type="submit"
              disabled={guardandoNovedad}
              className="btn bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs uppercase tracking-wider w-full rounded-xl"
            >
              {guardandoNovedad ? "Registrando..." : "Guardar Novedad"}
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm space-y-3">
            <h3 className="text-sm font-black text-slate-900 uppercase">
              Últimas Novedades Registradas
            </h3>
            {novedades.length === 0 ? (
              <p className="text-xs text-slate-500">No hay novedades registradas aún.</p>
            ) : (
              <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                {novedades.map((nov) => (
                  <div
                    key={nov.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">
                        DNI {nov.dni} {nov.apellidoNombre ? `• ${nov.apellidoNombre}` : ""}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-900 font-bold text-[10px]">
                        {nov.tipo}
                      </span>
                    </div>
                    <p className="text-slate-700">{nov.detalle}</p>
                    <p className="text-[10px] text-slate-400">
                      {nov.curso ? `${nov.curso}° "${nov.division}" • ` : ""}
                      {nov.creadoEn ? new Date(nov.creadoEn).toLocaleString("es-AR") : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PESTAÑA 3: BOLETÍN DIGITAL INTEGRADO */}
{pestana === "boletin" && <ModuloBoletinDigital />}

      {/* PESTAÑA 4: PRECEPTORES DADOS DE ALTA (SOLO ADMIN) */}
      {esAdmin && pestana === "preceptores" && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          {lista.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">
              No hay preceptores asignados. Usá el botón &quot;+ Dar alta preceptor&quot; para crear una cuenta de acceso.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {lista.map((p) => (
                <div
                  key={p.id || p.dni}
                  className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-1.5"
                >
                  <p className="text-xs font-bold text-slate-900">
                    {p.apellido}, {p.nombre}
                  </p>
                  <p className="text-[11px] text-slate-600 font-mono">DNI: {p.dni}</p>
                  {p.email && <p className="text-[11px] text-slate-500 truncate">{p.email}</p>}
                  <div className="pt-1 flex items-center gap-2">
                    <span className="inline-block px-2 py-0.5 bg-amber-100 text-amber-800 font-bold rounded text-[10px] uppercase">
                      Preceptor
                    </span>
                    {p.cambioPasswordObligatorio && (
                      <span className="inline-block px-2 py-0.5 bg-blue-50 text-blue-800 font-semibold rounded text-[10px]">
                        Clave inicial pendiente
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal DaisyUI para Dar Alta y Crear Cuenta de Acceso (SOLO ADMIN) */}
      {esAdmin && (
        <dialog id="alta_preceptor_modal" className="modal modal-bottom sm:modal-middle">
          <div className="modal-box bg-white text-slate-800 rounded-3xl p-6 sm:p-7 shadow-2xl border border-slate-200 max-w-md w-full relative">
            <button
              type="button"
              onClick={cerrarModalAlta}
              className="btn btn-sm btn-circle btn-ghost absolute right-4 top-4 text-slate-400 hover:text-slate-700"
            >
              ✕
            </button>

            <div className="space-y-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800 bg-blue-50 px-2.5 py-1 rounded-full">
                  Acceso Institucional • Rol Preceptor
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-2">Dar alta preceptor</h3>
                <p className="text-xs text-slate-500">
                  Se creará su usuario en Firestore con clave inicial igual a su DNI (deberá cambiarla en su primer ingreso).
                </p>
              </div>

              <form onSubmit={handleCrearCuenta} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Apellido *</label>
                  <input
                    type="text"
                    required
                    value={apellido}
                    onChange={(e) => setApellido(e.target.value)}
                    placeholder="Ej: Gómez"
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nombre *</label>
                  <input
                    type="text"
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Ej: Lucía"
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    DNI (Usuario y Clave Inicial) *
                  </label>
                  <input
                    type="text"
                    required
                    value={dni}
                    onChange={(e) => setDni(e.target.value)}
                    placeholder="Ej: 30123456"
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Correo electrónico (opcional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="preceptor@colegio.edu.ar"
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>

                {errorForm && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                    ⚠️ {errorForm}
                  </div>
                )}

                {exitoForm && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                    ✅ {exitoForm}
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={cerrarModalAlta}
                    className="w-1/2 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
                  >
                    Cerrar
                  </button>
                  <button
                    type="submit"
                    disabled={guardando}
                    className="w-1/2 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs rounded-xl transition-all shadow-sm cursor-pointer"
                  >
                    {guardando ? "Creando..." : "Crear cuenta"}
                  </button>
                </div>
              </form>
            </div>
          </div>

          <form method="dialog" className="modal-backdrop">
            <button onClick={cerrarModalAlta}>cerrar</button>
          </form>
        </dialog>
      )}
    </div>
  );
}