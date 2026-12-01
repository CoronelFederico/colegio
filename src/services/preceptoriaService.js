// src/services/preceptoriaService.js
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  query,
  where,
  orderBy,
  limit,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { obtenerBoletinPorDni } from "@/services/boletinService";

const COLECCION_ASISTENCIAS = "asistencias_2026";
const COLECCION_NOVEDADES = "novedades_preceptoria";
const COLECCION_BOLETINES = "boletines_2026";
const COLECCION_USUARIOS = "usuarios";

function normalizarDni(dni) {
  return String(dni || "").trim().replace(/\D/g, "");
}

function formatearFechaHoy() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

/**
 * Obtiene la lista base de alumnos desde boletines_2026 (opcionalmente filtrada por curso/división).
 */
export async function obtenerAlumnosCurso(curso = "", division = "") {
  const snap = await getDocs(collection(db, COLECCION_BOLETINES));
  const alumnos = snap.docs.map((d) => {
    const data = d.data() || {};
    const al = data.alumno || {};
    return {
      dni: normalizarDni(al.dni || d.id),
      apellidoNombre: al.apellidoNombre || "Sin nombre",
      curso: String(al.curso || "").trim(),
      division: String(al.division || "").trim(),
      turno: String(al.turno || "").trim(),
    };
  });

  return alumnos
    .filter((a) => {
      const coincideCurso = !curso.trim() || a.curso.toLowerCase() === curso.trim().toLowerCase();
      const coincideDiv = !division.trim() || a.division.toLowerCase() === division.trim().toLowerCase();
      return coincideCurso && coincideDiv;
    })
    .sort((a, b) => a.apellidoNombre.localeCompare(b.apellidoNombre));
}

/**
 * Carga la asistencia de una fecha puntual y un curso/división (si existe guardada).
 */
export async function obtenerAsistenciaFecha(fecha = formatearFechaHoy(), curso = "1", division = "a") {
  const docId = `${fecha}_${String(curso).trim()}_${String(division).trim()}`;
  const snap = await getDoc(doc(db, COLECCION_ASISTENCIAS, docId));
  if (!snap.exists()) return null;
  return snap.data();
}

/**
 * Guarda la asistencia diaria en Firestore y, si se indica, suma inasistencias en boletines_2026.
 */
export async function guardarAsistenciaDiaria({
  fecha = formatearFechaHoy(),
  curso = "1",
  division = "a",
  turno = "Mañana",
  cuatrimestre = "c1", // "c1" | "c2"
  registros = [], // [{ dni, apellidoNombre, estado: "P" | "A" | "T" | "J", peso: 0 | 1 | 0.25, observacion }]
  preceptor = {},
  actualizarBoletin = false,
}) {
  const cursoLimpio = String(curso).trim();
  const divisionLimpia = String(division).trim();
  const docId = `${fecha}_${cursoLimpio}_${divisionLimpia}`;

  const payload = {
    fecha,
    curso: cursoLimpio,
    division: divisionLimpia,
    turno,
    cuatrimestre,
    registros,
    registradoPor: {
      dni: preceptor.dni || "",
      nombre: preceptor.nombre || "",
    },
    actualizadoEn: new Date().toISOString(),
  };

  await setDoc(doc(db, COLECCION_ASISTENCIAS, docId), payload, { merge: true });

  if (actualizarBoletin) {
    for (const reg of registros) {
      const dniLimpio = normalizarDni(reg.dni);
      if (!dniLimpio || !reg.peso) continue;

      const boletin = await obtenerBoletinPorDni(dniLimpio);
      const actualInasist =
        parseFloat(
          String(boletin.promedioCuatrimestral?.[cuatrimestre]?.inasistencias || "0").replace(",", ".")
        ) || 0;
      const nuevaCantidad = (actualInasist + Number(reg.peso)).toFixed(2).replace(".", ",");

      const actualizado = {
        ...boletin,
        promedioCuatrimestral: {
          ...boletin.promedioCuatrimestral,
          [cuatrimestre]: {
            ...boletin.promedioCuatrimestral[cuatrimestre],
            inasistencias: nuevaCantidad,
          },
        },
      };

      await setDoc(
        doc(db, COLECCION_BOLETINES, dniLimpio),
        {
          promedioCuatrimestral: actualizado.promedioCuatrimestral,
          actualizadoEn: new Date().toISOString(),
        },
        { merge: true }
      );
    }
  }

  return payload;
}

/**
 * Registra una novedad / seguimiento de trayectoria de un alumno.
 */
export async function registrarNovedadAlumno({
  dni,
  apellidoNombre = "",
  curso = "",
  division = "",
  tipo = "Seguimiento", // "Seguimiento" | "Inasistencia / Familia" | "Convivencia" | "Citación"
  detalle,
  preceptor = {},
}) {
  const dniLimpio = normalizarDni(dni);
  if (!dniLimpio || !detalle?.trim()) {
    throw new Error("Completá el D.N.I. del alumno y el detalle de la novedad.");
  }

  const nueva = {
    dni: dniLimpio,
    apellidoNombre: apellidoNombre.trim(),
    curso: String(curso).trim(),
    division: String(division).trim(),
    tipo,
    detalle: detalle.trim(),
    registradoPor: {
      dni: preceptor.dni || "",
      nombre: preceptor.nombre || "",
    },
    creadoEn: new Date().toISOString(),
  };

  const docRef = await addDoc(collection(db, COLECCION_NOVEDADES), nueva);
  return { id: docRef.id, ...nueva };
}

/**
 * Extrae novedades recientes (filtradas por DNI si se especifica).
 */
export async function listarNovedades(dniFiltro = "") {
  const dniLimpio = normalizarDni(dniFiltro);
  const q = dniLimpio
    ? query(collection(db, COLECCION_NOVEDADES), where("dni", "==", dniLimpio), limit(30))
    : query(collection(db, COLECCION_NOVEDADES), orderBy("creadoEn", "desc"), limit(30));

  try {
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (e) {
    const snap = await getDocs(collection(db, COLECCION_NOVEDADES));
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((item) => !dniLimpio || item.dni === dniLimpio)
      .sort((a, b) => String(b.creadoEn || "").localeCompare(String(a.creadoEn || "")));
  }
}

/**
 * Crea una cuenta de acceso en Firestore para un nuevo preceptor.
 * Clave inicial: el DNI limpio. Obliga a cambiarla en el primer ingreso.
 */
export async function darAltaPreceptor({ nombre, apellido, dni, email = "" }) {
  const dniLimpio = normalizarDni(dni);
  const nombreLimpio = String(nombre || "").trim();
  const apellidoLimpio = String(apellido || "").trim();
  const emailLimpio = String(email || "").trim().toLowerCase();

  if (!dniLimpio || dniLimpio.length < 7) {
    throw new Error("Ingresá un DNI válido para crear la cuenta del preceptor.");
  }
  if (!nombreLimpio || !apellidoLimpio) {
    throw new Error("Completá el nombre y el apellido del preceptor.");
  }

  const qExistente = query(collection(db, COLECCION_USUARIOS), where("dni", "==", dniLimpio));
  const snapExistente = await getDocs(qExistente);

  if (!snapExistente.empty) {
    throw new Error(`Ya existe una cuenta registrada con el DNI ${dniLimpio}.`);
  }

  const nuevoUsuario = {
    dni: dniLimpio,
    password: dniLimpio,
    nombre: nombreLimpio,
    apellido: apellidoLimpio,
    email: emailLimpio,
    rol: "preceptor",
    activo: true,
    cambioPasswordObligatorio: true,
    creadoEn: new Date().toISOString(),
  };

  await setDoc(doc(db, COLECCION_USUARIOS, dniLimpio), nuevoUsuario);

  return { id: dniLimpio, ...nuevoUsuario };
}

/**
 * Lista todos los usuarios con rol "preceptor" desde Firestore.
 */
export async function listarPreceptores() {
  const q = query(collection(db, COLECCION_USUARIOS), where("rol", "==", "preceptor"));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => String(a.apellido || "").localeCompare(String(b.apellido || "")));
}