// src/services/authService.js
import { collection, query, where, getDocs, updateDoc, addDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

/**
 * Autentica a un usuario por DNI y contraseña.
 */
export async function autenticarUsuario(dni, password) {
  const dniLimpio = dni.trim().replace(/\D/g, "");
  if (!dniLimpio) throw new Error("Ingrese un DNI o CUIL válido.");

  const q = query(collection(db, "usuarios"), where("dni", "==", dniLimpio));
  const querySnapshot = await getDocs(q);

  if (querySnapshot.empty) {
    throw new Error("No se encontró un usuario registrado con ese DNI.");
  }

  const docSnap = querySnapshot.docs[0];
  const userData = docSnap.data();
  const passwordRegistrada = userData.password || dniLimpio;

  if (passwordRegistrada !== password.trim()) {
    throw new Error("Contraseña incorrecta.");
  }

  return {
    id: docSnap.id,
    docRef: docSnap.ref,
    data: userData,
    dni: dniLimpio,
    requiereCambioClave: userData.cambioPasswordObligatorio === true
  };
}

/**
 * Registra una solicitud de blanqueo de contraseña en Firestore.
 */
export async function solicitarBlanqueoClave(dni) {
  const dniLimpio = dni.trim().replace(/\D/g, "");
  if (!dniLimpio) throw new Error("Ingrese un DNI válido.");

  let nombreUsuario = "Usuario no registrado";
  let rolUsuario = "Desconocido";

  const q = query(collection(db, "usuarios"), where("dni", "==", dniLimpio));
  const querySnap = await getDocs(q);

  if (!querySnap.empty) {
    const data = querySnap.docs[0].data();
    nombreUsuario = `${data.nombre || ""} ${data.apellido || ""}`.trim() || "Sin nombre";
    rolUsuario = data.rol || "Sin rol";
  }

  await addDoc(collection(db, "solicitudes_blanqueo"), {
    dni: dniLimpio,
    nombre: nombreUsuario,
    rol: rolUsuario,
    estado: "pendiente",
    fechaSolicitud: new Date().toISOString(),
  });
}

/**
 * Actualiza la contraseña en el primer ingreso obligatorio.
 */
export async function actualizarPasswordObligatoria(userDocRef, nuevaPassword) {
  if (nuevaPassword.length < 6) {
    throw new Error("La contraseña debe tener al menos 6 caracteres.");
  }

  await updateDoc(userDocRef, {
    password: nuevaPassword,
    cambioPasswordObligatorio: false,
    actualizadoEn: new Date().toISOString()
  });
}