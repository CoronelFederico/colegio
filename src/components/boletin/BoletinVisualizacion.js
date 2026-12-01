// src/components/boletin/BoletinVisualizacion.jsx
"use client";

import { BOLETIN_POR_DEFECTO, calcularNivelYApoyo } from "@/services/boletinService";

function formatearNotaPdf(val) {
  const str = String(val ?? "").trim();
  if (!str) return "";
  const num = parseFloat(str.replace(",", "."));
  if (Number.isNaN(num)) return str;
  return num.toFixed(2).replace(".", ",");
}

function parsearCursoYDivision(al = {}) {
  const etiqueta = String(al.cursoEtiqueta || "").trim();
  let cursoNum = String(al.curso || "").replace(/\D/g, "") || "1";
  let divTexto = String(al.division || "").trim();
  let cicloTexto = String(al.ciclo || "").trim();

  if (etiqueta) {
    const mNum = etiqueta.match(/([1-5])/);
    if (mNum) cursoNum = mNum[1];

    if (/segunda/i.test(etiqueta)) divTexto = "b";
    else if (/primera/i.test(etiqueta) || /única/i.test(etiqueta) || /unica/i.test(etiqueta)) {
      divTexto = divTexto || "a";
    }

    const mCiclo = etiqueta.match(/\(([^)]+)\)/);
    if (mCiclo) cicloTexto = mCiclo[1].toUpperCase();
  }

  if (!cicloTexto) {
    cicloTexto =
      Number(cursoNum) <= 2 ? "CICLO BÁSICO (1° Y 2° AÑO)" : "CICLO ORIENTADO";
  } else if (cicloTexto === "CICLO BÁSICO") {
    cicloTexto = "CICLO BÁSICO (1° Y 2° AÑO)";
  }

  return {
    curso: cursoNum,
    division: divTexto || "a",
    ciclo: cicloTexto,
  };
}

function EncabezadoBoletin({ inst, al, cursoInfo }) {
  return (
    <div className="space-y-1.5">
      {/* Banda institucional superior */}
      <div className="grid grid-cols-12 items-center border border-slate-800 px-2.5 py-1.5 bg-white">
        <div className="col-span-3 flex items-center gap-2">
          <div className="border-l-4 border-sky-700 pl-2 leading-tight">
            <p className="text-[8px] font-bold tracking-wider text-slate-600 uppercase">
              MINISTERIO DE
            </p>
            <p className="text-[11px] font-black tracking-wide text-sky-900 uppercase">
              EDUCACIÓN
            </p>
          </div>
        </div>

        <div className="col-span-6 text-center leading-tight">
          <p className="text-[9px] font-bold text-slate-700">
            CICLO LECTIVO: <span className="font-black text-slate-900">{inst.cicloLectivo || "2026"}</span>
          </p>
          <p className="text-[8px] font-bold text-slate-600 uppercase">
            NOMBRE DE LA INSTITUCIÓN:
          </p>
          <p className="text-[10.5px] font-black text-slate-900 uppercase">
            {inst.nombre}
          </p>
        </div>

        <div className="col-span-3 text-right leading-tight">
          <p className="text-[8px] italic font-semibold text-rose-700">provincia que late</p>
          <p className="text-[11px] font-black text-sky-900 tracking-wide uppercase">
            BOLETÍN DIGITAL
          </p>
        </div>
      </div>

      {/* Datos personales del alumno */}
      <div className="border border-slate-800 text-[8.5px]">
        <div className="bg-slate-200 border-b border-slate-800 px-2 py-0.5 font-black text-center uppercase tracking-wider text-slate-900">
          DATOS PERSONALES DEL ALUMNO
        </div>
        <div className="grid grid-cols-12 border-b border-slate-800">
          <div className="col-span-6 px-2 py-1 border-r border-slate-800">
            <span className="font-bold text-slate-600">APELLIDO/S Y NOMBRE/S: </span>
            <span className="font-black text-slate-950">{al.apellidoNombre || ""}</span>
          </div>
          <div className="col-span-3 px-2 py-1 border-r border-slate-800">
            <span className="font-bold text-slate-600">D.N.I.: </span>
            <span className="font-black text-slate-950">{al.dni || ""}</span>
          </div>
          <div className="col-span-3 px-2 py-1">
            <span className="font-bold text-slate-600">TURNO: </span>
            <span className="font-black text-slate-950">{al.turno || "Mañana"}</span>
          </div>
        </div>
        <div className="grid grid-cols-12">
          <div className="col-span-4 px-2 py-1 border-r border-slate-800">
            <span className="font-bold text-slate-600">CICLO: </span>
            <span className="font-black text-slate-950">{cursoInfo.ciclo}</span>
          </div>
          <div className="col-span-3 px-2 py-1 border-r border-slate-800">
            <span className="font-bold text-slate-600">MODALIDAD: </span>
            <span className="font-black text-slate-950">
              {al.modalidad || "SECUNDARIA ORIENTADA"}
            </span>
          </div>
          <div className="col-span-2 px-2 py-1 border-r border-slate-800">
            <span className="font-bold text-slate-600">CURSO: </span>
            <span className="font-black text-slate-950">{cursoInfo.curso}</span>
            <span className="font-bold text-slate-600 ml-2">DIVISIÓN: </span>
            <span className="font-black text-slate-950">{cursoInfo.division}</span>
          </div>
          <div className="col-span-3 px-2 py-1">
            <span className="font-bold text-slate-600">ORIENTACIÓN: </span>
            <span className="font-black text-slate-950">
              {al.orientacion || "CIENCIAS SOCIALES"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function TablaCuatrimestre({ titulo, subtituloApoyo, filas }) {
  return (
    <table className="w-full border-collapse border border-slate-800 text-[8px]">
      <thead>
        <tr className="bg-slate-200 border-b border-slate-800">
          <th colSpan={6} className="py-1 px-1.5 text-center font-black uppercase text-[9px]">
            {titulo}
          </th>
        </tr>
        <tr className="bg-slate-100 border-b border-slate-800 text-[7px] leading-tight">
          <th className="border-r border-slate-800 p-1 text-center w-9">NUMERO ORDEN</th>
          <th className="border-r border-slate-800 p-1 text-left">ESPACIO CURRICULAR</th>
          <th className="border-r border-slate-800 p-1 text-center w-12">
            CANTIDAD DE INASISTENCIAS
          </th>
          <th className="border-r border-slate-800 p-1 text-center w-14">CALIFICACIÓN</th>
          <th className="border-r border-slate-800 p-1 text-center w-32">{subtituloApoyo}</th>
          <th className="p-1 text-center w-12">NIVEL DE DESEMPEÑO</th>
        </tr>
      </thead>
      <tbody>
        {filas.map((fila) => (
          <tr key={fila.orden} className="border-b border-slate-800 h-7">
            <td className="border-r border-slate-800 p-1 text-center font-bold">
              {fila.orden}
            </td>
            <td className="border-r border-slate-800 p-1 font-semibold text-slate-950">
              {fila.espacioCurricular}
            </td>
            <td className="border-r border-slate-800 p-1 text-center">
              {fila.inasistencias}
            </td>
            <td className="border-r border-slate-800 p-1 text-center font-black">
              {fila.calificacion}
            </td>
            <td className="border-r border-slate-800 p-1 text-center text-[6.8px] leading-tight font-semibold">
              {fila.apoyo}
            </td>
            <td className="p-1 text-center font-black">{fila.nivel}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function BloqueReferencias({ numeroPagina }) {
  return (
    <div className="border border-slate-800 p-2 text-[7px] leading-snug space-y-0.5 bg-white">
      <p className="font-black uppercase text-[7.5px]">REFERENCIAS</p>
      <p>Se consignan las siglas correspondientes a los siguientes niveles de logro:</p>
      <p>
        <strong>• L.I. - Logros iniciales (1-2-3-4-5):</strong> Los/as estudiantes requieren
        afianzar contenidos y capacidades. Necesitan más tiempo para lograrlo y/o apoyo escolar.
        Manifiestan dificultades en los aprendizajes prioritarios para la etapa. El Informe
        incluirá sugerencias para poder brindarles ayuda, tanto escolar como extraescolar, que le
        permitan alcanzar los aprendizajes esperados.
      </p>
      <p>
        <strong>• L.B. - Logros Básicos (6):</strong> Los/as estudiantes disponen de contenidos y
        capacidades elementales para la etapa, están en camino de lograr los aprendizajes
        prioritarios y necesitan de apoyo y acompañamiento durante un tiempo razonable para
        lograrlo satisfactoriamente. El Informe incluirá sugerencias para poder brindarles ayuda,
        tanto escolar como extraescolar, que le permitan alcanzar los aprendizajes esperados.
      </p>
      <p>
        <strong>• L.S. - Logros Satisfactorios (7-8):</strong> Los/as estudiantes evidencian un
        progreso favorable o satisfactorio acordes a lo esperado. Disponen de los contenidos y
        capacidades necesarios para avanzar en los aprendizajes en la siguiente etapa.
      </p>
      <p>
        <strong>• L.D. - Logros Destacados (9-10):</strong> Los/as estudiantes manifiestan los
        aprendizajes de manera consolidada y destacada con relación a lo previsto para la etapa.
        Disponen de los contenidos y capacidades necesarios y podrán profundizar o ampliar los
        mismos durante la siguiente etapa.
      </p>
      <div className="flex items-center justify-between pt-0.5 font-bold">
        <span>S.V.: Sin Vinculación &nbsp;&nbsp;|&nbsp;&nbsp; P.A.: Pendiente de Aprobación</span>
        <span>Página {numeroPagina}</span>
      </div>
    </div>
  );
}

export default function BoletinVisualizacion({ boletin, aprobado = false, onCerrar }) {
  const inst = { ...BOLETIN_POR_DEFECTO.institucion, ...(boletin?.institucion || {}) };
  const al = { ...BOLETIN_POR_DEFECTO.alumno, ...(boletin?.alumno || {}) };
  const cursoInfo = parsearCursoYDivision(al);

  // Construir exactamente 13 filas de materias (01 a 13)
  const materiasEntrada = Array.isArray(boletin?.materias) ? boletin.materias : [];
  const filas13 = Array.from({ length: 13 }, (_, idx) => {
    const orden = String(idx + 1).padStart(2, "0");
    const m = materiasEntrada[idx] || {};

    const notaC1 = m.primerCuatrimestre ?? m.c1?.calificacion ?? "";
    const notaC2 = m.segundoCuatrimestre ?? m.c2?.calificacion ?? "";

    const autoC1 = calcularNivelYApoyo(notaC1);
    const autoC2 = calcularNivelYApoyo(notaC2);

    return {
      orden,
      espacioCurricular: m.espacioCurricular || "",
      c1: {
        orden,
        espacioCurricular: m.espacioCurricular || "",
        inasistencias: m.c1?.inasistencias || "",
        calificacion: formatearNotaPdf(notaC1),
        apoyo: m.c1?.apoyo || autoC1.apoyo,
        nivel: m.c1?.nivel || autoC1.nivel,
      },
      c2: {
        orden,
        espacioCurricular: m.espacioCurricular || "",
        inasistencias: m.c2?.inasistencias || "",
        calificacion: formatearNotaPdf(notaC2),
        apoyo: m.c2?.apoyo || autoC2.apoyo,
        nivel: m.c2?.nivel || autoC2.nivel,
      },
    };
  });

  // Cálculo del Orden 14 (Promedio Cuatrimestral)
  const notasC1Validas = materiasEntrada
    .map((m) => parseFloat(String(m?.primerCuatrimestre ?? m?.c1?.calificacion ?? "").replace(",", ".")))
    .filter((n) => !Number.isNaN(n));
  const notasC2Validas = materiasEntrada
    .map((m) => parseFloat(String(m?.segundoCuatrimestre ?? m?.c2?.calificacion ?? "").replace(",", ".")))
    .filter((n) => !Number.isNaN(n));

  const promC1Num = notasC1Validas.length
    ? notasC1Validas.reduce((a, b) => a + b, 0) / notasC1Validas.length
    : null;
  const promC2Num = notasC2Validas.length
    ? notasC2Validas.reduce((a, b) => a + b, 0) / notasC2Validas.length
    : null;

  const autoPromC1 = promC1Num !== null ? calcularNivelYApoyo(promC1Num) : { nivel: "", apoyo: "" };
  const autoPromC2 = promC2Num !== null ? calcularNivelYApoyo(promC2Num) : { nivel: "", apoyo: "" };

  const promC1 = {
    orden: "14",
    espacioCurricular: "PROMEDIO CUATRIMESTRAL",
    inasistencias: boletin?.promedioCuatrimestral?.c1?.inasistencias || "",
    calificacion:
      promC1Num !== null
        ? promC1Num.toFixed(2).replace(".", ",")
        : formatearNotaPdf(boletin?.promedioCuatrimestral?.c1?.calificacion || "0"),
    apoyo: boletin?.promedioCuatrimestral?.c1?.apoyo || autoPromC1.apoyo,
    nivel: boletin?.promedioCuatrimestral?.c1?.nivel || autoPromC1.nivel,
  };

  const promC2 = {
    orden: "14",
    espacioCurricular: "PROMEDIO CUATRIMESTRAL",
    inasistencias: boletin?.promedioCuatrimestral?.c2?.inasistencias || "",
    calificacion:
      promC2Num !== null
        ? promC2Num.toFixed(2).replace(".", ",")
        : formatearNotaPdf(boletin?.promedioCuatrimestral?.c2?.calificacion || "0"),
    apoyo: boletin?.promedioCuatrimestral?.c2?.apoyo || autoPromC2.apoyo,
    nivel: boletin?.promedioCuatrimestral?.c2?.nivel || autoPromC2.nivel,
  };

  const pag1Filas = filas13.slice(0, 5); // Órdenes 01 a 05
  const pag2Filas = filas13.slice(5, 13); // Órdenes 06 a 13

  return (
    <div className="space-y-6 text-slate-950">
      {/* Estilos dedicados para impresión A4 apaisada al 100% */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 8mm;
          }
          body * {
            visibility: hidden;
          }
          #zona-impresion-boletin,
          #zona-impresion-boletin * {
            visibility: visible;
          }
          #zona-impresion-boletin {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          .hoja-boletin-pdf {
            page-break-after: always;
            break-after: page;
            box-shadow: none !important;
            border: none !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .hoja-boletin-pdf:last-child {
            page-break-after: auto;
            break-after: auto;
          }
        }
      `}</style>

      {/* Barra de control en pantalla */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-900 bg-blue-50 px-2.5 py-1 rounded-full">
            Vista Oficial en Página • 3 Hojas A4 Apaisadas
          </span>
          <h3 className="text-base font-black text-slate-900 mt-1">
            Boletín Digital 2026 — {al.apellidoNombre || "Alumno"}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          {aprobado && (
            <button
              type="button"
              onClick={() => window.print()}
              className="btn btn-sm bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl cursor-pointer"
            >
              Generar PDF
            </button>
          )}
          {onCerrar && (
            <button
              type="button"
              onClick={onCerrar}
              className="btn btn-sm bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 font-bold text-xs rounded-xl cursor-pointer"
            >
              Ocultar vista
            </button>
          )}
        </div>
      </div>

      {/* CONTENEDOR DE LAS 3 HOJAS OFICIALES */}
      <div id="zona-impresion-boletin" className="space-y-8">
        {/* ================= PÁGINA 1 (ÓRDENES 01 A 05) ================= */}
        <div className="hoja-boletin-pdf bg-white border border-slate-300 rounded-xl p-4 shadow-sm space-y-2.5">
          <EncabezadoBoletin inst={inst} al={al} cursoInfo={cursoInfo} />

          <div className="grid grid-cols-1 lg:grid-cols-2 print:grid-cols-2 gap-2.5">
            <TablaCuatrimestre
              titulo="1er CUATRIMESTRE"
              subtituloApoyo="APOYO ESCOLAR REQUERIDO PARA EL SEGUNDO CUATRIMESTRE"
              filas={pag1Filas.map((f) => f.c1)}
            />
            <TablaCuatrimestre
              titulo="2do CUATRIMESTRE"
              subtituloApoyo="APOYO ESCOLAR REQUERIDO PARA LA ETAPA DE ACREDITACIÓN"
              filas={pag1Filas.map((f) => f.c2)}
            />
          </div>

          <BloqueReferencias numeroPagina={1} />
        </div>

        {/* ================= PÁGINA 2 (ÓRDENES 06 A 13) ================= */}
        <div className="hoja-boletin-pdf bg-white border border-slate-300 rounded-xl p-4 shadow-sm space-y-2.5">
          <EncabezadoBoletin inst={inst} al={al} cursoInfo={cursoInfo} />

          <div className="grid grid-cols-1 lg:grid-cols-2 print:grid-cols-2 gap-2.5">
            <TablaCuatrimestre
              titulo="1er CUATRIMESTRE"
              subtituloApoyo="APOYO ESCOLAR REQUERIDO PARA EL SEGUNDO CUATRIMESTRE"
              filas={pag2Filas.map((f) => f.c1)}
            />
            <TablaCuatrimestre
              titulo="2do CUATRIMESTRE"
              subtituloApoyo="APOYO ESCOLAR REQUERIDO PARA LA ETAPA DE ACREDITACIÓN"
              filas={pag2Filas.map((f) => f.c2)}
            />
          </div>

          <BloqueReferencias numeroPagina={2} />
        </div>

        {/* ================= PÁGINA 3 (ORDEN 14 PROMEDIO + APOYO + FIRMAS) ================= */}
        <div className="hoja-boletin-pdf bg-white border border-slate-300 rounded-xl p-4 shadow-sm space-y-2.5">
          <EncabezadoBoletin inst={inst} al={al} cursoInfo={cursoInfo} />

          <div className="grid grid-cols-1 lg:grid-cols-2 print:grid-cols-2 gap-2.5">
            <TablaCuatrimestre
              titulo="1er CUATRIMESTRE"
              subtituloApoyo="APOYO ESCOLAR REQUERIDO PARA EL SEGUNDO CUATRIMESTRE"
              filas={[promC1]}
            />
            <TablaCuatrimestre
              titulo="2do CUATRIMESTRE"
              subtituloApoyo="APOYO ESCOLAR REQUERIDO PARA LA ETAPA DE ACREDITACIÓN"
              filas={[promC2]}
            />
          </div>

          {/* Referencias del Apoyo Escolar */}
          <div className="border border-slate-800 p-2 text-[7px] leading-snug space-y-1 bg-slate-50">
            <p className="font-black uppercase text-[7.5px]">
              Referencias del Apoyo Escolar para el/la estudiante
            </p>
            <p>
              <strong>Recuperación/Apropiación de saberes:</strong> Requiere de enseñanza
              intensificada, con espacios y tiempos específicos o complementarios al horario
              escolar habitual; bajo la guía de los/as docente y con adaptación de
              recursos/materiales para acceder los a contenidos y capacidades que se consideran
              imprescindibles para cada espacio curricular. Se planifican en forma semanal durante
              el cuatrimestre.
            </p>
            <p>
              <strong>Fortalecimiento de Saberes:</strong> Requiere de acompañamiento directo
              (tutorías, orientación) o indirecto (materiales de autoaprendizajes, guías de estudio,
              etc.) que le permitirán afianzar saberes y capacidades propio de cada espacio
              curricular. Se planifican para tiempos y espacios específicos durante el cuatrimestre.
            </p>
            <p>
              <strong>Profundización de Saberes:</strong> Requiere de actividades de apoyo de
              enriquecimiento o ampliación (actividades de investigación, actividades de
              autoaprendizaje, tareas de mayor nivel y complejidad, etc.) de aquellos saberes y
              capacidades que le permitirán continuar aprendiendo con mayores niveles de autonomía.
            </p>
          </div>

          <BloqueReferencias numeroPagina={3} />

          {/* Firmas oficiales al pie de la página 3 */}
          <div className="grid grid-cols-2 gap-16 pt-8 px-12 text-center text-[8.5px]">
            <div className="border-t border-slate-900 pt-1 font-bold">
              Firma del Director/a - Rector/a
            </div>
            <div className="border-t border-slate-900 pt-1 font-bold">
              Firma de Padre/Madre/tutor/a
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}