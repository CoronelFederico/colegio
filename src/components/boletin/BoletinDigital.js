// src/components/boletin/BoletinDigital.jsx
"use client";

import { BOLETIN_POR_DEFECTO } from "@/services/boletinService";
import { generarBoletinPdf } from "@/services/boletinPdfService";


export default function BoletinDigital({ datos = BOLETIN_POR_DEFECTO }) {
  const inst = { ...BOLETIN_POR_DEFECTO.institucion, ...(datos?.institucion || {}) };
  const al = { ...BOLETIN_POR_DEFECTO.alumno, ...(datos?.alumno || {}) };
  const materias =
    Array.isArray(datos?.materias) && datos.materias.length === 13
      ? datos.materias
      : BOLETIN_POR_DEFECTO.materias;
  const prom = {
    ...BOLETIN_POR_DEFECTO.promedioCuatrimestral,
    ...(datos?.promedioCuatrimestral || {}),
  };
  const refs = {
    ...BOLETIN_POR_DEFECTO.referencias,
    ...(datos?.referencias || {}),
  };



  return (
    <div className="space-y-8 text-slate-900">
      {/* PÁGINA 1: ENCABEZADO, DATOS DEL ALUMNO Y GRILLA DE CALIFICACIONES (ÓRDENES 01 A 14) */}
      <section className="bg-white border border-slate-300 rounded-2xl p-5 sm:p-7 shadow-sm space-y-5">
        <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-blue-900">
              Ciclo Lectivo {inst.cicloLectivo} • {inst.resoluciones}
            </p>
            <h2 className="text-base sm:text-lg font-black text-slate-900">{inst.nombre}</h2>
          </div>
          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 font-bold text-[11px] self-start sm:self-auto">
            Boletín Digital • Hoja 1 de 3
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-500 block">
              Apellido y Nombre
            </span>
            <span className="font-bold text-slate-900">
              {al.apellidoNombre || "—"}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-500 block">D.N.I.</span>
            <span className="font-mono font-bold text-slate-900">{al.dni || "—"}</span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-500 block">
              Curso y Ciclo
            </span>
            <span className="font-bold text-slate-900">
              {al.cursoEtiqueta || `${al.curso || ""} ${al.division || ""}`}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-500 block">
              Turno / Orientación
            </span>
            <span className="font-semibold text-slate-800">
              {al.turno || "—"} • {al.orientacion || "—"}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-[11px] border-collapse">
            <thead>
              <tr className="bg-blue-950 text-white">
                <th className="p-2 text-center w-12">Orden</th>
                <th className="p-2 text-left">Espacio Curricular</th>
                <th className="p-2 text-center" colSpan={4}>
                  1° Cuatrimestre
                </th>
                <th className="p-2 text-center" colSpan={4}>
                  2° Cuatrimestre
                </th>
              </tr>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 text-[10px]">
                <th className="p-1.5 text-center">#</th>
                <th className="p-1.5 text-left">Asignatura</th>
                <th className="p-1.5 text-center">Inas.</th>
                <th className="p-1.5 text-center">Calif.</th>
                <th className="p-1.5 text-left">Apoyo</th>
                <th className="p-1.5 text-center">Nivel</th>
                <th className="p-1.5 text-center">Inas.</th>
                <th className="p-1.5 text-center">Calif.</th>
                <th className="p-1.5 text-left">Apoyo</th>
                <th className="p-1.5 text-center">Nivel</th>
              </tr>
            </thead>
            <tbody>
              {materias.map((m) => (
                <tr key={m.orden} className="border-b border-slate-100">
                  <td className="p-1.5 text-center font-mono font-bold text-slate-500">
                    {m.orden}
                  </td>
                  <td className="p-1.5 font-semibold text-slate-900">
                    {m.espacioCurricular || ""}
                  </td>
                  <td className="p-1.5 text-center font-mono">{m.c1?.inasistencias || ""}</td>
                  <td className="p-1.5 text-center font-bold">{m.c1?.calificacion || ""}</td>
                  <td className="p-1.5 text-slate-600">{m.c1?.apoyo || ""}</td>
                  <td className="p-1.5 text-center font-bold text-blue-900">
                    {m.c1?.nivel || ""}
                  </td>
                  <td className="p-1.5 text-center font-mono">{m.c2?.inasistencias || ""}</td>
                  <td className="p-1.5 text-center font-bold">{m.c2?.calificacion || ""}</td>
                  <td className="p-1.5 text-slate-600">{m.c2?.apoyo || ""}</td>
                  <td className="p-1.5 text-center font-bold text-blue-900">
                    {m.c2?.nivel || ""}
                  </td>
                </tr>
              ))}
              <tr className="bg-amber-50/80 font-bold border-t-2 border-slate-300">
                <td className="p-2 text-center font-mono">{prom.orden || "14"}</td>
                <td className="p-2 text-slate-900 uppercase">Promedio Cuatrimestral</td>
                <td className="p-2 text-center font-mono">{prom.c1?.inasistencias || ""}</td>
                <td className="p-2 text-center text-blue-950">{prom.c1?.calificacion || ""}</td>
                <td className="p-2">{prom.c1?.apoyo || ""}</td>
                <td className="p-2 text-center">{prom.c1?.nivel || ""}</td>
                <td className="p-2 text-center font-mono">{prom.c2?.inasistencias || ""}</td>
                <td className="p-2 text-center text-blue-950">{prom.c2?.calificacion || ""}</td>
                <td className="p-2">{prom.c2?.apoyo || ""}</td>
                <td className="p-2 text-center">{prom.c2?.nivel || ""}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* PÁGINA 2: REFERENCIAS DE NIVELES DE LOGRO Y APOYO ESCOLAR */}
      <section className="bg-white border border-slate-300 rounded-2xl p-5 sm:p-7 shadow-sm space-y-5 page-break-before">
        <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
          <h3 className="text-base font-black text-slate-900">
            Referencias de Evaluación y Apoyo Escolar
          </h3>
          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 font-bold text-[11px]">
            Hoja 2 de 3
          </span>
        </div>

        <div className="space-y-2.5">
          <h4 className="text-xs font-black uppercase text-blue-900">Niveles de Logro</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {(refs.niveles || []).map((n) => (
              <div key={n.codigo} className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                <p className="font-bold text-slate-900">
                  {n.codigo} — {n.titulo}
                </p>
                <p className="text-slate-600 text-[11px] mt-1">{n.texto}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          <h4 className="text-xs font-black uppercase text-blue-900">
            Instancias de Apoyo Escolar
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            {(refs.apoyoEscolar || []).map((ap) => (
              <div key={ap.titulo} className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                <p className="font-bold text-slate-900">{ap.titulo}</p>
                <p className="text-slate-600 text-[11px] mt-1">{ap.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PÁGINA 3: NOTIFICACIÓN FAMILIAR Y FIRMAS */}
      <section className="bg-white border border-slate-300 rounded-2xl p-5 sm:p-7 shadow-sm space-y-6">
        <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
          <h3 className="text-base font-black text-slate-900">
            Constancia de Notificación y Firmas Institucionales
          </h3>
          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 font-bold text-[11px]">
            Hoja 3 de 3
          </span>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          Queda constancia de que la familia / adulto responsable ha tomado conocimiento del informe
          de trayectoria escolar correspondiente al Ciclo Lectivo {inst.cicloLectivo} de{" "}
          <strong>{al.apellidoNombre || "el/la estudiante"}</strong>.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 text-center text-xs">
          <div className="border-t border-slate-400 pt-2 font-semibold text-slate-700">
            Firma Padre / Madre / Tutor
          </div>
          <div className="border-t border-slate-400 pt-2 font-semibold text-slate-700">
            Preceptor / Secretaría
          </div>
          <div className="border-t border-slate-400 pt-2 font-semibold text-slate-700">
            Dirección Institucional
          </div>
        </div>
      </section>
    </div>
  );
}