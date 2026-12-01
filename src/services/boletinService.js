// src/services/boletinService.js
import { doc, getDoc, setDoc, collection, getDocs, deleteDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

const COLECCION_BOLETINES = "boletines_2026";

export const CURSOS_BOLETIN = [
  "1° Primera (Ciclo Básico)",
  "1° Segunda (Ciclo Básico)",
  "2° Primera (Ciclo Básico)",
  "2° Segunda (Ciclo Básico)",
  "3° Primera (Ciclo Orientado)",
  "3° Segunda (Ciclo Orientado)",
  "4° Única (Ciclo Orientado)",
  "5° Única (Finalización de Nivel)",
];

// Materias oficiales según planilla (Año 1 a 5 - Ciencias Sociales)[cite: 2]
export const MATERIAS_POR_ANIO = {
  1: [
    "Lengua y Literatura",
    "Matemática",
    "Geografía",
    "Formación Ética y Ciudadana",
    "Educación Física",
    "Biología",
    "Historia",
    "Lengua Extranjera",
    "Física y Química",
    "Educación Tecnológica",
    "Educación Artística",
  ],
  2: [
    "Lengua y Literatura",
    "Matemática",
    "Geografía",
    "Formación Ética y Ciudadana",
    "Educación Física",
    "Biología",
    "Historia",
    "Lengua Extranjera",
    "Física y Química",
    "Educación Tecnológica",
    "Educación Artística",
  ],
  3: [
    "Lengua y Literatura",
    "Matemática",
    "Geografía",
    "Construcción de Ciudadanía",
    "Educación Física",
    "Biología",
    "Historia",
    "Lengua Extranjera",
    "Física",
    "Psicología",
    "Educación Artística",
    "Comunicación, Cultura y Sociedad",
  ],
  4: [
    "Lengua y Literatura",
    "Matemática",
    "Geografía",
    "Construcción de Ciudadanía",
    "Educación Física",
    "Química",
    "Historia",
    "Lengua Extranjera",
    "Ciencia, Tecnología y Sociedad",
    "Ciencias Políticas",
    "Espacio Opcional",
    "Economía",
  ],
  5: [
    "Lengua y Literatura",
    "Matemática",
    "Política y Gestión Ambiental",
    "Construcción de Ciudadanía",
    "Educación Física",
    "Proyecto de Investigación e Intervención socio-comunitaria",
    "Filosofía",
    "Lengua Extranjera",
    "Ciencia, Tecnología y Sociedad",
    "Sociología",
    "Espacio Opcional",
    "Antropología",
  ],
};

export function extraerAnioDesdeCurso(cursoEtiqueta = "", curso = "") {
  const texto = `${cursoEtiqueta} ${curso}`;
  const match = texto.match(/[1-5]/);
  return match ? Number(match[0]) : 1;
}

export function construirMateriasPorAnio(anio = 1) {
  const lista = MATERIAS_POR_ANIO[anio] || MATERIAS_POR_ANIO[1];
  return lista.map((nombre, idx) => ({
    id: `mat_${anio}_${idx + 1}`,
    orden: String(idx + 1).padStart(2, "0"),
    espacioCurricular: nombre,
    primerCuatrimestre: "",
    segundoCuatrimestre: "",
    integradorDiciembre: "",
    integradorFebrero: "",
    finalizada: false,
    editando: false,
    c1: { inasistencias: "", calificacion: "", apoyo: "", nivel: "" },
    c2: { inasistencias: "", calificacion: "", apoyo: "", nivel: "" },
  }));
}

export const BOLETIN_POR_DEFECTO = {
  institucion: {
    cicloLectivo: "2026",
    nombre: 'COLEGIO PROV. PRESBÍTERO "VIRGILIO CARLOS FERREYRA"',
    resoluciones: "Resoluciones del M. E. 1677/20 – 200",
    logoMinisterioUrl: "",
    logoProvinciaUrl: "",
    logoColegioUrl: "/logo.png",
  },
  alumno: {
    apellidoNombre: "",
    dni: "",
    modalidad: "SECUNDARIA ORIENTADA",
    cursoEtiqueta: "1° Primera (Ciclo Básico)",
    curso: "1°",
    division: "Primera",
    turno: "Mañana",
    ciclo: "Ciclo Básico",
    orientacion: "CIENCIAS SOCIALES",
    paEstado: "Pendiente de Aprobación",
  },
  materias: construirMateriasPorAnio(1),
  promedioCuatrimestral: {
    orden: "14",
    c1: { inasistencias: "", calificacion: "", apoyo: "", nivel: "" },
    c2: { inasistencias: "", calificacion: "", apoyo: "", nivel: "" },
  },
};

function normalizarDni(dni) {
  return String(dni || "").trim().replace(/\D/g, "");
}

export function calcularPromediosCuatrimestrales(materias = []) {
  const c1Vals = [];
  const c2Vals = [];

  for (const m of materias) {
    const n1 = parseFloat(String(m?.primerCuatrimestre ?? m?.c1?.calificacion ?? "").replace(",", "."));
    const n2 = parseFloat(String(m?.segundoCuatrimestre ?? m?.c2?.calificacion ?? "").replace(",", "."));
    if (!Number.isNaN(n1)) c1Vals.push(n1);
    if (!Number.isNaN(n2)) c2Vals.push(n2);
  }

  return {
    prom1: c1Vals.length ? (c1Vals.reduce((a, b) => a + b, 0) / c1Vals.length).toFixed(2) : "",
    prom2: c2Vals.length ? (c2Vals.reduce((a, b) => a + b, 0) / c2Vals.length).toFixed(2) : "",
  };
}

export async function guardarBoletinPorDni(dni, data) {
  const dniLimpio = normalizarDni(dni);
  if (!dniLimpio) {
    throw new Error("Ingresá un D.N.I. válido para guardar el boletín.");
  }

  const materiasLimpias = Array.isArray(data?.materias)
    ? data.materias.map((m, idx) => {
        const c1Calif = m.primerCuatrimestre ?? m.c1?.calificacion ?? "";
        const c2Calif = m.segundoCuatrimestre ?? m.c2?.calificacion ?? "";
        return {
          id: m.id || `mat_${idx + 1}`,
          orden: String(idx + 1).padStart(2, "0"),
          espacioCurricular: m.espacioCurricular || "",
          primerCuatrimestre: c1Calif,
          segundoCuatrimestre: c2Calif,
          integradorDiciembre: m.integradorDiciembre || "",
          integradorFebrero: m.integradorFebrero || "",
          finalizada: Boolean(m.finalizada),
          editando: false,
          c1: {
            inasistencias: m.c1?.inasistencias || "",
            calificacion: c1Calif,
            apoyo: m.c1?.apoyo || "",
            nivel: m.c1?.nivel || "",
          },
          c2: {
            inasistencias: m.c2?.inasistencias || "",
            calificacion: c2Calif,
            apoyo: m.c2?.apoyo || "",
            nivel: m.c2?.nivel || "",
          },
        };
      })
    : construirMateriasPorAnio(extraerAnioDesdeCurso(data?.alumno?.cursoEtiqueta, data?.alumno?.curso));

  const { prom1, prom2 } = calcularPromediosCuatrimestrales(materiasLimpias);

  const payload = {
    ...BOLETIN_POR_DEFECTO,
    ...data,
    alumno: {
      ...BOLETIN_POR_DEFECTO.alumno,
      ...(data?.alumno || {}),
      dni: dniLimpio,
    },
    materias: materiasLimpias,
    promedioCuatrimestral: {
      orden: "14",
      c1: {
        ...(data?.promedioCuatrimestral?.c1 || {}),
        calificacion: prom1 || data?.promedioCuatrimestral?.c1?.calificacion || "",
      },
      c2: {
        ...(data?.promedioCuatrimestral?.c2 || {}),
        calificacion: prom2 || data?.promedioCuatrimestral?.c2?.calificacion || "",
      },
    },
    actualizadoEn: new Date().toISOString(),
  };

  await setDoc(doc(db, COLECCION_BOLETINES, dniLimpio), payload, { merge: true });
  return payload;
}

export async function obtenerBoletinPorDni(dni) {
  const dniLimpio = normalizarDni(dni);
  if (!dniLimpio) return BOLETIN_POR_DEFECTO;

  const snap = await getDoc(doc(db, COLECCION_BOLETINES, dniLimpio));
  if (!snap.exists()) {
    return {
      ...BOLETIN_POR_DEFECTO,
      alumno: {
        ...BOLETIN_POR_DEFECTO.alumno,
        dni: dniLimpio,
      },
    };
  }

  const guardado = snap.data();
  const anio = extraerAnioDesdeCurso(guardado?.alumno?.cursoEtiqueta, guardado?.alumno?.curso);
  const materiasBase =
    Array.isArray(guardado.materias) && guardado.materias.length > 0
      ? guardado.materias
      : construirMateriasPorAnio(anio);

  return {
    ...BOLETIN_POR_DEFECTO,
    ...guardado,
    institucion: { ...BOLETIN_POR_DEFECTO.institucion, ...(guardado.institucion || {}) },
    alumno: { ...BOLETIN_POR_DEFECTO.alumno, ...(guardado.alumno || {}), dni: dniLimpio },
    materias: materiasBase.map((m, idx) => ({
      ...m,
      orden: String(idx + 1).padStart(2, "0"),
      primerCuatrimestre: m.primerCuatrimestre ?? m.c1?.calificacion ?? "",
      segundoCuatrimestre: m.segundoCuatrimestre ?? m.c2?.calificacion ?? "",
      integradorDiciembre: m.integradorDiciembre ?? "",
      integradorFebrero: m.integradorFebrero ?? "",
      finalizada: Boolean(m.finalizada),
      editando: false,
    })),
    promedioCuatrimestral: {
      ...BOLETIN_POR_DEFECTO.promedioCuatrimestral,
      ...(guardado.promedioCuatrimestral || {}),
    },
  };
}

export async function listarBoletinesCargados() {
  const snap = await getDocs(collection(db, COLECCION_BOLETINES));
  return snap.docs.map((d) => {
    const data = d.data() || {};
    const al = data.alumno || {};
    const cursoEtiqueta =
      al.cursoEtiqueta ||
      [al.curso, al.division].filter(Boolean).join(" ") +
        (al.ciclo ? ` (${al.ciclo})` : "");

    return {
      id: d.id,
      dni: al.dni || d.id,
      apellidoNombre: al.apellidoNombre || "Sin nombre",
      cursoEtiqueta: cursoEtiqueta.trim() || "1° Primera (Ciclo Básico)",
      orientacion: al.orientacion || "CIENCIAS SOCIALES",
      promC1: data?.promedioCuatrimestral?.c1?.calificacion || "-",
      promC2: data?.promedioCuatrimestral?.c2?.calificacion || "-",
    };
  });
}

export async function eliminarBoletinPorDni(dni) {
  const dniLimpio = normalizarDni(dni);
  if (!dniLimpio) {
    throw new Error("D.N.I. inválido para eliminar el registro.");
  }
  await deleteDoc(doc(db, COLECCION_BOLETINES, dniLimpio));
}

export function calcularNivelYApoyo(notaRaw) {
  const texto = String(notaRaw ?? "").trim().replace(",", ".");
  if (!texto) return { nivel: "", apoyo: "", notaFormateada: "" };

  const num = parseFloat(texto);
  if (Number.isNaN(num)) {
    return { nivel: "", apoyo: "", notaFormateada: texto };
  }

  const notaFormateada = num.toFixed(2).replace(".", ",");

  if (num < 6) {
    return {
      nivel: "LI",
      apoyo: "RECUPERACIÓN/APROPIACIÓN DE SABERES",
      notaFormateada,
    };
  }
  if (num < 7) {
    return {
      nivel: "LB",
      apoyo: "FORTALECIMIENTO DE SABERES",
      notaFormateada,
    };
  }
  if (num < 9) {
    return {
      nivel: "LS",
      apoyo: "PROFUNDIZACIÓN DE SABERES",
      notaFormateada,
    };
  }
  return {
    nivel: "LD",
    apoyo: "PROFUNDIZACIÓN DE SABERES",
    notaFormateada,
  };
}