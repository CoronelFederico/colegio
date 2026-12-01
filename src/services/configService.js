// src/services/configService.js
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

export async function obtenerTerminosYCondiciones() {
  try {
    const snap = await getDoc(doc(db, "configuracion", "terminos"));
    if (snap.exists()) {
      return snap.data().contenido || "Términos y condiciones por defecto del Portal Escolar...";
    }
    return "No se encontraron los términos configurados.";
  } catch (error) {
    console.error("Error al obtener términos:", error);
    return "Error al cargar la información legal.";
  }
}

export async function actualizarTerminosYCondiciones(nuevoContenido) {
  try {
    await updateDoc(doc(db, "configuracion", "terminos"), {
      contenido: nuevoContenido,
      actualizadoEn: new Date().toISOString()
    });
  } catch (error) {
    console.error("Error al actualizar términos:", error);
    throw new Error("No se pudo guardar la actualización.");
  }
}