// src/services/invitacionesPadresService.js
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

const COLECCION_INVITACIONES = "invitaciones_padres_2026";
const DOC_UNICO_ID = "tarjeta_general";

export const INVITACION_POR_DEFECTO = {
  id: DOC_UNICO_ID,
  titulo: "Acto Académico de Colación — Promoción 2026",
  subtitulo: "Ceremonia de Egresados y Entrega de Certificados",
  institucion: 'COLEGIO PROV. PRESBÍTERO "VIRGILIO CARLOS FERREYRA"',
  cursoDestino: "Egresados y Familias",
  fecha: "",
  hora: "",
  lugar: "Salón Institucional",
  ubicacionMaps: "",
  mensaje:
    "Con profundo orgullo y alegría, invitamos a las familias y seres queridos a compartir este momento tan especial donde celebramos el esfuerzo, el crecimiento y el cierre de una etapa inolvidable de nuestros/as estudiantes.",
  programaActo: [
    "Recepción de autoridades, docentes, egresados y familias",
    "Ingreso de las Banderas de Ceremonia y palabras alusivas",
    "Entrega de diplomas y reconocimientos a la promoción",
    "Cierre institucional y fotografías de egresados",
  ],
  confirmaciones: [],
};

export async function obtenerInvitacionUnica() {
  const ref = doc(db, COLECCION_INVITACIONES, DOC_UNICO_ID);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    return { ...INVITACION_POR_DEFECTO };
  }
  const data = snap.data();
  return {
    ...INVITACION_POR_DEFECTO,
    ...data,
    programaActo:
      Array.isArray(data.programaActo) && data.programaActo.length > 0
        ? data.programaActo
        : INVITACION_POR_DEFECTO.programaActo,
    id: DOC_UNICO_ID,
  };
}

export async function guardarInvitacionUnica(datos) {
  const programaNormalizado = Array.isArray(datos.programaActo)
    ? datos.programaActo.map((x) => String(x || "").trim()).filter(Boolean)
    : String(datos.programaActo || "")
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean);

  const payload = {
    ...INVITACION_POR_DEFECTO,
    ...datos,
    programaActo:
      programaNormalizado.length > 0
        ? programaNormalizado
        : INVITACION_POR_DEFECTO.programaActo,
    id: DOC_UNICO_ID,
    actualizadoEn: new Date().toISOString(),
  };

  await setDoc(doc(db, COLECCION_INVITACIONES, DOC_UNICO_ID), payload, { merge: true });
  return payload;
}

export async function registrarConfirmacionPadre({ nombrePadre, alumnoDni, presente }) {
  const actual = await obtenerInvitacionUnica();
  const prev = Array.isArray(actual.confirmaciones) ? actual.confirmaciones : [];

  const nueva = {
    id: `${Date.now()}`,
    nombrePadre: String(nombrePadre || "").trim(),
    alumnoDni: String(alumnoDni || "").trim(),
    presente: Boolean(presente),
    fechaRegistro: new Date().toISOString(),
  };

  await setDoc(
    doc(db, COLECCION_INVITACIONES, DOC_UNICO_ID),
    { confirmaciones: [...prev, nueva] },
    { merge: true }
  );

  return nueva;
}