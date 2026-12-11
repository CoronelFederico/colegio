// src/services/invitacionColacionService.js
import {
  doc,
  getDoc,
  setDoc,
  addDoc,
  collection,
  serverTimestamp,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "@/lib/firebase"; // asegurate de exportar `storage` en src/lib/firebase.js

const DOC_INVITACION = doc(db, "colacion_invitaciones", "principal");

export async function subirWebpAStorage(blob, indiceCara) {
  if (!storage) {
    throw new Error("Firebase Storage no está configurado en @/lib/firebase");
  }
  const ruta = `colacion_2026/cara_${indiceCara + 1}_${Date.now()}.webp`;
  const archivoRef = ref(storage, ruta);
  await uploadBytes(archivoRef, blob, { contentType: "image/webp" });
  return await getDownloadURL(archivoRef);
}

export async function guardarInvitacionFirebase({ datos, caras }) {
  // caras tiene { etiqueta, subtitulo, url, blob }
  const carasLimpias = [];

  for (let i = 0; i < caras.length; i++) {
    const cara = caras[i];
    let urlFinal = cara.url || "";

    // Si hay un Blob nuevo convertido a WebP, lo subimos a Storage
    if (cara.blob) {
      urlFinal = await subirWebpAStorage(cara.blob, i);
    }

    carasLimpias.push({
      etiqueta: cara.etiqueta,
      subtitulo: cara.subtitulo || "",
      url: urlFinal,
    });
  }

  const payload = {
    ...datos,
    caras: carasLimpias,
    actualizadoEn: serverTimestamp(),
  };

  await setDoc(DOC_INVITACION, payload, { merge: true });
  return { datos, caras: carasLimpias };
}

export async function obtenerInvitacionFirebase() {
  const snap = await getDoc(DOC_INVITACION);
  if (!snap.exists()) return null;
  return snap.data();
}

export async function guardarConfirmacionFirebase({
  familiaNombre,
  dniAlumno,
  asiste,
}) {
  await addDoc(collection(db, "colacion_confirmaciones"), {
    familiaNombre: familiaNombre.trim(),
    dniAlumno: (dniAlumno || "").trim(),
    asiste: Boolean(asiste),
    creadoEn: serverTimestamp(),
  });
}