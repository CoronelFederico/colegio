// src/services/boletinPdfService.js
import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { BOLETIN_POR_DEFECTO, calcularNivelYApoyo } from "@/services/boletinService";

function formatearNota(val) {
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

    if (/segunda/i.test(etiqueta)) {
      divTexto = "b";
    } else if (/primera/i.test(etiqueta) || /única/i.test(etiqueta) || /unica/i.test(etiqueta)) {
      divTexto = divTexto || "a";
    }

    const mCiclo = etiqueta.match(/\(([^)]+)\)/);
    if (mCiclo) cicloTexto = mCiclo[1].toUpperCase();
  }

  if (!cicloTexto) {
    cicloTexto = Number(cursoNum) <= 2 ? "CICLO BÁSICO (1° Y 2° AÑO)" : "CICLO ORIENTADO";
  } else if (cicloTexto === "CICLO BÁSICO") {
    cicloTexto = "CICLO BÁSICO (1° Y 2° AÑO)";
  }

  return {
    curso: cursoNum,
    division: divTexto || "a",
    ciclo: cicloTexto,
  };
}

function construirTodasLasFilas(boletin = {}) {
  const materiasEntrada = Array.isArray(boletin?.materias) ? boletin.materias : [];

  const filas13 = Array.from({ length: 13 }, (_, idx) => {
    const orden = String(idx + 1).padStart(2, "0");
    const m = materiasEntrada[idx] || {};

    const notaC1 = m.primerCuatrimestre ?? m.c1?.calificacion ?? "";
    const notaC2 = m.segundoCuatrimestre ?? m.c2?.calificacion ?? "";

    const autoC1 = calcularNivelYApoyo(notaC1);
    const autoC2 = calcularNivelYApoyo(notaC2);

    const tieneC1 = String(notaC1).trim() !== "";
    const tieneC2 = String(notaC2).trim() !== "";

    return {
      orden,
      espacioCurricular: m.espacioCurricular || "",
      c1: {
        orden,
        espacioCurricular: m.espacioCurricular || "",
        inasistencias: m.c1?.inasistencias || "",
        calificacion: formatearNota(notaC1),
        nivel: m.c1?.nivel || autoC1.nivel || (tieneC1 ? "" : "0"),
        apoyo: m.c1?.apoyo || autoC1.apoyo,
      },
      c2: {
        orden,
        espacioCurricular: m.espacioCurricular || "",
        inasistencias: m.c2?.inasistencias || "",
        calificacion: formatearNota(notaC2),
        nivel: m.c2?.nivel || autoC2.nivel || (tieneC2 ? "" : "0"),
        apoyo: m.c2?.apoyo || autoC2.apoyo,
      },
    };
  });

  const notasC1 = materiasEntrada
    .map((m) =>
      parseFloat(String(m?.primerCuatrimestre ?? m?.c1?.calificacion ?? "").replace(",", "."))
    )
    .filter((n) => !Number.isNaN(n));

  const notasC2 = materiasEntrada
    .map((m) =>
      parseFloat(String(m?.segundoCuatrimestre ?? m?.c2?.calificacion ?? "").replace(",", "."))
    )
    .filter((n) => !Number.isNaN(n));

  const promC1Num = notasC1.length ? notasC1.reduce((a, b) => a + b, 0) / notasC1.length : null;
  const promC2Num = notasC2.length ? notasC2.reduce((a, b) => a + b, 0) / notasC2.length : null;

  const autoPromC1 = promC1Num !== null ? calcularNivelYApoyo(promC1Num) : { nivel: "", apoyo: "" };
  const autoPromC2 = promC2Num !== null ? calcularNivelYApoyo(promC2Num) : { nivel: "", apoyo: "" };

  const promC1 = {
    orden: "14",
    espacioCurricular: "",
    inasistencias: boletin?.promedioCuatrimestral?.c1?.inasistencias || "",
    calificacion: "",
    nivel: boletin?.promedioCuatrimestral?.c1?.nivel || "0",
    apoyo: boletin?.promedioCuatrimestral?.c1?.apoyo || autoPromC1.apoyo,
    promedioTexto:
      promC1Num !== null
        ? promC1Num.toFixed(2).replace(".", ",")
        : formatearNota(boletin?.promedioCuatrimestral?.c1?.calificacion || "0,00"),
  };

  const promC2 = {
    orden: "14",
    espacioCurricular: "",
    inasistencias: boletin?.promedioCuatrimestral?.c2?.inasistencias || "",
    calificacion: "",
    nivel: boletin?.promedioCuatrimestral?.c2?.nivel || "0",
    apoyo: boletin?.promedioCuatrimestral?.c2?.apoyo || autoPromC2.apoyo,
    promedioTexto:
      promC2Num !== null
        ? promC2Num.toFixed(2).replace(".", ",")
        : formatearNota(boletin?.promedioCuatrimestral?.c2?.calificacion || "0,00"),
  };

  return { filas13, promC1, promC2 };
}

function dibujarEncabezadoSinLogo(doc, { inst, qrDataUrl }) {
  const marginX = 6;
  const width = 297 - marginX * 2; // 285mm de ancho útil en A4 landscape

  if (qrDataUrl) {
    doc.addImage(qrDataUrl, "PNG", marginX + width - 13, 5, 12.5, 12.5);
  }

  const barY = 18;
  doc.setFillColor(0, 0, 0);
  doc.rect(marginX, barY, width, 6.8, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text(`CICLO LECTIVO: ${inst.cicloLectivo || "2026"}`, marginX + 8, barY + 4.7);
  doc.text("BOLETÍN DIGITAL", marginX + width - 2.5, barY + 4.7, { align: "right" });

  doc.setTextColor(0, 0, 0);
  return barY + 8.2;
}

function dibujarDatosYReferencias(doc, { inst, al, cursoInfo, startY }) {
  const marginX = 6;
  const leftW = 139;
  const gap = 5;
  const rightX = marginX + leftW + gap;
  const rightW = 297 - marginX - rightX; // 141mm

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.text("NOMBRE DE LA INSTITUCIÓN:", marginX + 6, startY + 2);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.2);
  const nombreInst = String(
    inst.nombre || 'COLEGIO PROV. PRESBÍTERO "VIRGILIO CARLOS FERREYRA"'
  ).toUpperCase();
  doc.text(nombreInst, marginX + 82, startY + 5, { align: "center" });
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.35);
  doc.line(marginX + 38, startY + 6.4, marginX + leftW - 4, startY + 6.4);

  const dpY = startY + 7.6;
  doc.setFillColor(0, 0, 0);
  doc.rect(marginX, dpY, leftW, 5.2, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.text("DATOS PERSONALES DEL ALUMNO", marginX + leftW / 2, dpY + 3.6, { align: "center" });
  doc.setTextColor(0, 0, 0);

  const apeY = dpY + 9;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.text("APELLIDO/S Y NOMBRE/S:", marginX + 8, apeY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.text(String(al.apellidoNombre || ""), marginX + 80, apeY, { align: "center" });
  doc.line(marginX + 38, apeY + 1.4, marginX + leftW - 4, apeY + 1.4);

  const cicY = apeY + 5.6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.text("CICLO:", marginX + 1, cicY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.text(cursoInfo.ciclo, marginX + 31, cicY, { align: "center" });
  doc.line(marginX + 10, cicY + 1.4, marginX + 52, cicY + 1.4);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.text("D.N.I.:", marginX + 56, cicY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.text(String(al.dni || ""), marginX + 80, cicY, { align: "center" });
  doc.line(marginX + 64, cicY + 1.4, marginX + 96, cicY + 1.4);

  const modY = cicY + 5.6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.text("MODALIDAD:", marginX + 14, modY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.text(String(al.modalidad || "SECUNDARIA ORIENTADA"), marginX + 56, modY, { align: "center" });
  doc.line(marginX + 38, modY + 1.4, marginX + 75, modY + 1.4);

  doc.setFont("helvetica", "normal");
  doc.text("CURSO:", marginX + 78, modY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.text(cursoInfo.curso, marginX + 116, modY, { align: "center" });
  doc.line(marginX + 96, modY + 1.4, marginX + leftW - 4, modY + 1.4);

  const divY = modY + 5.2;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.text("DIVISIÓN:", marginX + 78, divY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.text(cursoInfo.division, marginX + 116, divY, { align: "center" });
  doc.line(marginX + 96, divY + 1.4, marginX + leftW - 4, divY + 1.4);

  const oriY = divY + 4.8;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.text("ORIENTACIÓN:", marginX + 13, oriY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.text(String(al.orientacion || "CIENCIAS SOCIALES"), marginX + 56, oriY, {
    align: "center",
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.text("TURNO:", marginX + 78, oriY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.text(String(al.turno || "Mañana"), marginX + 116, oriY, { align: "center" });
  doc.setLineWidth(0.55);
  doc.line(marginX + 96, oriY + 1.4, marginX + leftW - 4, oriY + 1.4);
  doc.setLineWidth(0.35);

  const refH = 38.5;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(170, 170, 170);
  doc.setLineWidth(0.25);
  doc.rect(rightX, startY + 0.6, rightW, refH, "FD");

  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("REFERENCIAS", rightX + rightW / 2, startY + 3.6, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.text(
    "Se consignan las siglas correspondientes a los siguientes niveles de logro:",
    rightX + rightW / 2,
    startY + 6.3,
    { align: "center" }
  );

  const refs = [
    "• L.I. - Logros iniciales (1-2-3-4-5): Requieren afianzar contenidos y capacidades; más tiempo y/o apoyo escolar.",
    "• L.B. - Logros Básicos (6): Contenidos y capacidades elementales; en camino de lograr aprendizajes prioritarios.",
    "• L.S. - Logros Satisfactorios (7-8): Progreso favorable o satisfactorio acorde a lo esperado para la etapa.",
    "• L.D. - Logros Destacados (9-10): Aprendizajes consolidados y destacados con relación a lo previsto.",
    "• S.V.: Sin Vinculación   |   • P.A.: Pendiente de Aprobación",
  ];

  let ry = startY + 9.4;
  refs.forEach((txt) => {
    const wrapped = doc.splitTextToSize(txt, rightW - 4);
    wrapped.forEach((linea) => {
      if (ry < startY + 0.6 + refH - 1.2) {
        doc.text(linea, rightX + 2, ry);
        ry += 2.75;
      }
    });
  });

  return Math.max(oriY + 4, startY + 0.6 + refH + 2);
}

function dibujarTablaCuatrimestre(doc, {
  x,
  y,
  width,
  titulo,
  subtituloApoyo,
  filas,
  rowH = 7.4,
  headerH = 13.5,
  incluirPromedio = false,
  promedioValor = "",
}) {
  const wOrden = 9;
  const wInas = 9;
  const wCalif = 13.5;
  const wNivel = 9.5;
  const wApoyo = 44;
  const wMateria = width - (wOrden + wInas + wCalif + wNivel + wApoyo);

  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.3);

  const negroX = x + wOrden + wMateria;
  const negroW = width - (wOrden + wMateria);
  const hCuatri = 5.4;
  doc.setFillColor(0, 0, 0);
  doc.rect(negroX, y, negroW, hCuatri, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text(titulo, negroX + negroW / 2, y + 3.8, { align: "center" });
  doc.setTextColor(0, 0, 0);

  const colHeaderY = y + hCuatri;

  doc.rect(x, y, wOrden, hCuatri + headerH);
  doc.rect(x + wOrden, y, wMateria, hCuatri + headerH);
  doc.rect(x + wOrden + wMateria, colHeaderY, wInas, headerH);
  doc.rect(x + wOrden + wMateria + wInas, colHeaderY, wCalif, headerH);
  doc.rect(x + wOrden + wMateria + wInas + wCalif, colHeaderY, wNivel, headerH);
  doc.rect(x + wOrden + wMateria + wInas + wCalif + wNivel, colHeaderY, wApoyo, headerH);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.8);
  doc.text("ORDEN", x + wOrden / 2 + 1.2, colHeaderY + headerH - 2, { angle: 90 });
  doc.text("INASIST.", x + wOrden + wMateria + wInas / 2 + 1.2, colHeaderY + headerH - 2, {
    angle: 90,
  });
  doc.text(
    "CALIF.",
    x + wOrden + wMateria + wInas + wCalif / 2 + 1.2,
    colHeaderY + headerH - 2,
    { angle: 90 }
  );
  doc.text(
    "NIVEL",
    x + wOrden + wMateria + wInas + wCalif + wNivel / 2 + 1.2,
    colHeaderY + headerH - 2,
    { angle: 90 }
  );

  doc.setFontSize(7.6);
  doc.text("ESPACIO CURRICULAR", x + wOrden + wMateria / 2, colHeaderY + headerH / 2 + 1.2, {
    align: "center",
  });

  const apoyoX = x + wOrden + wMateria + wInas + wCalif + wNivel;
  doc.setFontSize(6.3);
  const apoyoLineas = doc.splitTextToSize(subtituloApoyo, wApoyo - 3);
  doc.text(apoyoLineas, apoyoX + wApoyo / 2, colHeaderY + headerH / 2 - 1, {
    align: "center",
  });

  let filaY = colHeaderY + headerH;

  filas.forEach((f) => {
    doc.rect(x, filaY, wOrden, rowH);
    doc.rect(x + wOrden, filaY, wMateria, rowH);
    doc.rect(x + wOrden + wMateria, filaY, wInas, rowH);
    doc.rect(x + wOrden + wMateria + wInas, filaY, wCalif, rowH);
    doc.rect(x + wOrden + wMateria + wInas + wCalif, filaY, wNivel, rowH);
    doc.rect(x + wOrden + wMateria + wInas + wCalif + wNivel, filaY, wApoyo, rowH);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.2);
    doc.text(String(f.orden), x + wOrden / 2, filaY + rowH * 0.68, { align: "center" });

    doc.setFontSize(7.2);
    doc.text(String(f.espacioCurricular || ""), x + wOrden + wMateria / 2, filaY + rowH * 0.68, {
      align: "center",
    });

    doc.text(
      String(f.inasistencias || ""),
      x + wOrden + wMateria + wInas / 2,
      filaY + rowH * 0.68,
      { align: "center" }
    );

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.8);
    doc.text(
      String(f.calificacion || ""),
      x + wOrden + wMateria + wInas + wCalif / 2,
      filaY + rowH * 0.68,
      { align: "center" }
    );

    doc.text(
      String(f.nivel || ""),
      x + wOrden + wMateria + wInas + wCalif + wNivel / 2,
      filaY + rowH * 0.68,
      { align: "center" }
    );

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.2);
    doc.text(String(f.apoyo || ""), apoyoX + wApoyo / 2, filaY + rowH * 0.66, {
      align: "center",
    });

    filaY += rowH;
  });

  if (incluirPromedio) {
    const promW = wMateria + wInas + wCalif;
    const promX = x + wOrden;
    const promH = 9;
    doc.setFillColor(140, 140, 140);
    doc.setDrawColor(140, 140, 140);
    doc.rect(promX, filaY, promW, promH, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.2);
    doc.text("PROMEDIO CUATRIMESTRAL", promX + promW * 0.42, filaY + 6, { align: "center" });
    doc.text(String(promedioValor || "0,00"), promX + promW * 0.85, filaY + 6, {
      align: "center",
    });
    doc.setTextColor(0, 0, 0);
    doc.setDrawColor(0, 0, 0);
    filaY += promH + 3;
  }

  return filaY;
}

export async function generarBoletinPdf(boletin, aprobado = false) {
  const inst = { ...BOLETIN_POR_DEFECTO.institucion, ...(boletin?.institucion || {}) };
  const al = { ...BOLETIN_POR_DEFECTO.alumno, ...(boletin?.alumno || {}) };
  const cursoInfo = parsearCursoYDivision(al);
  const { filas13, promC1, promC2 } = construirTodasLasFilas(boletin);

  const qrDataUrl = await QRCode.toDataURL(
    JSON.stringify({
      dni: al.dni || "",
      alumno: al.apellidoNombre || "",
      curso: `${cursoInfo.curso}${cursoInfo.division}`,
      estado: aprobado ? "APROBADO" : "PENDIENTE",
    }),
    { margin: 1, width: 140 }
  );

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const marginX = 6;
  const totalW = 297 - marginX * 2; // 285mm
  const gapTablas = 5;
  const tableW = (totalW - gapTablas) / 2; // 140mm cada tabla

  // ================= PÁGINA 1 (ÓRDENES 01 A 13 AL 100% DE LA HOJA) =================
  const s1 = dibujarEncabezadoSinLogo(doc, { inst, qrDataUrl });
  const t1 = dibujarDatosYReferencias(doc, { inst, al, cursoInfo, startY: s1 });

  // Espacio disponible hasta y = 199mm -> 13 filas ocupan ~100mm (~7.7mm por fila)
  const espacioDisponibleP1 = 199 - t1 - 18.9; // resta 5.4 + 13.5 de cabecera
  const rowHP1 = Math.max(7.2, espacioDisponibleP1 / 13);

  dibujarTablaCuatrimestre(doc, {
    x: marginX,
    y: t1,
    width: tableW,
    titulo: "1er CUATRIMESTRE",
    subtituloApoyo: "APOYO ESCOLAR REQUERIDO PARA EL SEGUNDO CUATRIMESTRE",
    filas: filas13.map((f) => f.c1),
    rowH: rowHP1,
    headerH: 13.5,
  });

  dibujarTablaCuatrimestre(doc, {
    x: marginX + tableW + gapTablas,
    y: t1,
    width: tableW,
    titulo: "2do CUATRIMESTRE",
    subtituloApoyo: "APOYO ESCOLAR REQUERIDO PARA LA ETAPA DE ACREDITACIÓN",
    filas: filas13.map((f) => f.c2),
    rowH: rowHP1,
    headerH: 13.5,
  });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.2);
  doc.text("Página 1", 148.5, 204, { align: "center" });

  // ================= PÁGINA 2 (ORDEN 14 + PROMEDIO + APOYO + FIRMAS) =================
  doc.addPage("a4", "landscape");
  const s2 = dibujarEncabezadoSinLogo(doc, { inst, qrDataUrl });
  const t2 = dibujarDatosYReferencias(doc, { inst, al, cursoInfo, startY: s2 });

  const afterPromY = dibujarTablaCuatrimestre(doc, {
    x: marginX,
    y: t2,
    width: tableW,
    titulo: "1er CUATRIMESTRE",
    subtituloApoyo: "APOYO ESCOLAR REQUERIDO PARA EL SEGUNDO CUATRIMESTRE",
    filas: [promC1],
    rowH: 9,
    headerH: 22,
    incluirPromedio: true,
    promedioValor: promC1.promedioTexto,
  });

  dibujarTablaCuatrimestre(doc, {
    x: marginX + tableW + gapTablas,
    y: t2,
    width: tableW,
    titulo: "2do CUATRIMESTRE",
    subtituloApoyo: "APOYO ESCOLAR REQUERIDO PARA LA ETAPA DE ACREDITACIÓN",
    filas: [promC2],
    rowH: 9,
    headerH: 22,
    incluirPromedio: true,
    promedioValor: promC2.promedioTexto,
  });

  const botY = afterPromY + 2;
  const botH = 200 - botY; // ocupa hasta el pie de la página 2
  const apoyoW = 162;
  const firmaW = totalW - apoyoW - 5;
  const firmaX = marginX + apoyoW + 5;

  doc.setDrawColor(150, 150, 150);
  doc.setLineWidth(0.3);
  doc.rect(marginX, botY, apoyoW, botH);
  doc.rect(firmaX, botY, firmaW, botH);

  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.text("Referencias del Apoyo Escolar para el/la estudiante", marginX + apoyoW / 2, botY + 4, {
    align: "center",
  });

  const apoyosDetalle = [
    {
      titulo: "Recuperación/Apropiación de saberes: ",
      texto:
        "Enseñanza intensificada con espacios y tiempos específicos o complementarios bajo guía docente y adaptación de recursos.",
    },
    {
      titulo: "Fortalecimiento de Saberes: ",
      texto:
        "Acompañamiento directo (tutorías, orientación) o indirecto (guías de estudio, materiales de autoaprendizaje).",
    },
    {
      titulo: "Profundización de Saberes: ",
      texto:
        "Actividades de enriquecimiento o ampliación (investigación, tareas de mayor complejidad) con mayor autonomía.",
    },
  ];

  let ay = botY + 8;
  apoyosDetalle.forEach((item) => {
    const fullLine = `${item.titulo}${item.texto}`;
    const wrapped = doc.splitTextToSize(fullLine, apoyoW - 5);
    wrapped.forEach((l) => {
      if (ay < botY + botH - 2) {
        doc.setFont("helvetica", l.startsWith(item.titulo.slice(0, 14)) ? "bold" : "normal");
        doc.setFontSize(6);
        doc.text(l, marginX + 2.5, ay);
        ay += 3.2;
      }
    });
  });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("Firma del Director/a - Rector/a", firmaX + 6, botY + botH - 7);
  doc.text("Firma de Padre/Madre/tutor/a", firmaX + firmaW * 0.54, botY + botH - 7);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.2);
  doc.text("Página 2", 148.5, 204, { align: "center" });

  const nombreArchivo = `${al.apellidoNombre || "Boletin"}${cursoInfo.curso}${cursoInfo.division}${al.turno || "Mañana"}${al.orientacion || "CIENCIAS SOCIALES"}`
    .replace(/\s+/g, " ")
    .trim();

  doc.save(`${nombreArchivo}.pdf`);
}