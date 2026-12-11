// src/components/invitaciones/CargaDatosInvitacion.jsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "@/lib/firebase";

const DOC_INVITACION = doc(db, "colacion_invitaciones", "principal");

const IMAGENES_INICIALES = [
  { etiqueta: "Imagen 1 — Cara Exterior", preview: "", blob: null, url: "" },
  { etiqueta: "Imagen 2 — Cara Interior", preview: "", blob: null, url: "" },
];

export default function CargaDatosInvitacion() {
  const router = useRouter();

  const [datos, setDatos] = useState({
    titulo: "Acto de Colación",
    promocion: "Promoción 2026",
    fecha: "",
    hora: "",
    lugar: "",
    mensaje: "",
  });

  const [imagenes, setImagenes] = useState(IMAGENES_INICIALES);
  const [aviso, setAviso] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [guardando, setGuardando] = useState(false);

  // Cargar datos e imágenes ya guardados en Firestore
  useEffect(() => {
    getDoc(DOC_INVITACION)
      .then((snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        const {
          imagenExterior,
          imagenInterior,
          caras,
          actualizadoEn,
          ...soloDatos
        } = data;

        setDatos((prev) => ({ ...prev, ...soloDatos }));

        const extUrl =
          imagenExterior ||
          (Array.isArray(caras) ? caras[0]?.frenteUrl || caras[0]?.url : "") ||
          "";
        const intUrl =
          imagenInterior ||
          (Array.isArray(caras) ? caras[1]?.frenteUrl || caras[1]?.url : "") ||
          "";

        setImagenes([
          {
            etiqueta: "Imagen 1 — Cara Exterior",
            preview: extUrl,
            blob: null,
            url: extUrl,
          },
          {
            etiqueta: "Imagen 2 — Cara Interior",
            preview: intUrl,
            blob: null,
            url: intUrl,
          },
        ]);
      })
      .catch((err) => {
        console.error("Error leyendo invitación:", err);
      });
  }, []);

  const convertirAWebp = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new window.Image();
        img.onload = () => {
          const maxAncho = 1080;
          const ancho = img.width > maxAncho ? maxAncho : img.width;
          const alto =
            img.width > maxAncho
              ? Math.round((img.height * maxAncho) / img.width)
              : img.height;

          const canvas = document.createElement("canvas");
          canvas.width = ancho;
          canvas.height = alto;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, ancho, alto);

          canvas.toBlob(
            (blob) => {
              if (!blob) {
                return reject(new Error("El navegador no pudo generar WebP"));
              }
              const r2 = new FileReader();
              r2.onload = () =>
                resolve({
                  dataUrl: r2.result,
                  blob,
                  kb: Math.round(blob.size / 1024),
                });
              r2.onerror = () => reject(new Error("Error leyendo WebP"));
              r2.readAsDataURL(blob);
            },
            "image/webp",
            0.82
          );
        };
        img.onerror = () => reject(new Error("No se pudo cargar la imagen"));
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error("No se pudo leer el archivo"));
      reader.readAsDataURL(file);
    });

  const handleSubirImagen = async (indice, e) => {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (!archivo) return;

    setErrorMsg("");
    setAviso("");

    try {
      const webp = await convertirAWebp(archivo);
      setImagenes((prev) =>
        prev.map((item, i) =>
          i === indice
            ? { ...item, preview: webp.dataUrl, blob: webp.blob }
            : item
        )
      );
      setAviso(
        `${imagenes[idx]?.etiqueta || `Imagen ${indice + 1}`} lista en WebP (${webp.kb} KB). Tocá "Guardar en Firebase".`
      );
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || "Error al procesar la imagen.");
    }
  };

  const subirWebpAStorage = async (blob, nombreBase) => {
    if (!storage) {
      throw new Error("Firebase Storage no está inicializado en @/lib/firebase");
    }
    const ruta = `colacion_2026/${nombreBase}_${Date.now()}.webp`;
    const storageRef = ref(storage, ruta);
    await uploadBytes(storageRef, blob, { contentType: "image/webp" });
    return await getDownloadURL(storageRef);
  };

  const resolverImagenFinal = async (item, nombreBase) => {
    if (!item?.blob) {
      return { url: item?.url || "", viaStorage: false, errorStorage: null };
    }

    try {
      const urlDescarga = await subirWebpAStorage(item.blob, nombreBase);
      return { url: urlDescarga, viaStorage: true, errorStorage: null };
    } catch (err) {
      console.error(`Error subiendo ${nombreBase} a Storage:`, err);
      // Respaldo liviano en Firestore si el WebP pesa menos de 650 KB
      const esLiviana = item.blob.size < 650 * 1024;
      if (esLiviana && typeof item.preview === "string" && item.preview.startsWith("data:image/webp")) {
        return {
          url: item.preview,
          viaStorage: false,
          errorStorage: err?.code || err?.message || "storage/unknown",
        };
      }
      throw err;
    }
  };

  const handleGuardarFirebase = async (e) => {
    e.preventDefault();
    setGuardando(true);
    setErrorMsg("");
    setAviso("");

    try {
      const resExt = await resolverImagenFinal(imagenes[0], "exterior");
      const resInt = await resolverImagenFinal(imagenes[1], "interior");

      await setDoc(
        DOC_INVITACION,
        {
          ...datos,
          imagenExterior: resExt.url,
          imagenInterior: resInt.url,
          actualizadoEn: serverTimestamp(),
        },
        { merge: true }
      );

      setImagenes([
        {
          etiqueta: "Imagen 1 — Cara Exterior",
          preview: resExt.url,
          blob: null,
          url: resExt.url,
        },
        {
          etiqueta: "Imagen 2 — Cara Interior",
          preview: resInt.url,
          blob: null,
          url: resInt.url,
        },
      ]);

      const huboFalloStorage = resExt.errorStorage || resInt.errorStorage;
      if (huboFalloStorage) {
        setAviso(
          `Guardado en Firestore (respaldo WebP). Storage devolvió: ${huboFalloStorage}.`
        );
      } else {
        setAviso("¡Datos y 2 imágenes WebP guardados en Firebase!");
      }
    } catch (err) {
      console.error("Error guardando en Firebase:", err);
      setErrorMsg(
        err?.message ||
          "Error al guardar en Firebase. Revisá Storage, Firestore y .env.local."
      );
    } finally {
      setGuardando(false);
    }
  };

  return (
    <form onSubmit={handleGuardarFirebase} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-black text-[#1e295d]">
            Datos e Imágenes de la Invitación
          </h2>
          <p className="text-xs text-slate-500">
            Cargá los datos del acto y las 2 imágenes completas (exterior e interior) en WebP.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={guardando}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-all cursor-pointer disabled:opacity-60"
          >
            {guardando ? "Guardando..." : "Guardar en Firebase"}
          </button>

          <button
            type="button"
            onClick={() => router.push("/invitaciones")}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#1e295d] hover:bg-[#2b3b85] text-white transition-all cursor-pointer"
          >
            Ir a la Tarjeta →
          </button>
        </div>
      </div>

      {aviso && (
        <p className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
          {aviso}
        </p>
      )}
      {errorMsg && (
        <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
          {errorMsg}
        </p>
      )}

      {/* Datos necesarios */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
        <div>
          <label className="block font-bold text-slate-700 mb-1">Título</label>
          <input
            type="text"
            value={datos.titulo}
            onChange={(e) => setDatos({ ...datos, titulo: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-xl"
          />
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">Promoción</label>
          <input
            type="text"
            value={datos.promocion}
            onChange={(e) => setDatos({ ...datos, promocion: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-xl"
          />
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">Fecha</label>
          <input
            type="text"
            value={datos.fecha}
            onChange={(e) => setDatos({ ...datos, fecha: e.target.value })}
            placeholder="Ej: 16 de Diciembre de 2026"
            className="w-full px-3 py-2 border border-slate-300 rounded-xl"
          />
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">Hora</label>
          <input
            type="text"
            value={datos.hora}
            onChange={(e) => setDatos({ ...datos, hora: e.target.value })}
            placeholder="Ej: 09:00 hs"
            className="w-full px-3 py-2 border border-slate-300 rounded-xl"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block font-bold text-slate-700 mb-1">Lugar</label>
          <input
            type="text"
            value={datos.lugar}
            onChange={(e) => setDatos({ ...datos, lugar: e.target.value })}
            placeholder="Ej: Salón / Sede del Colegio"
            className="w-full px-3 py-2 border border-slate-300 rounded-xl"
          />
        </div>

        <div className="sm:col-span-2 lg:col-span-3">
          <label className="block font-bold text-slate-700 mb-1">Mensaje</label>
          <textarea
            rows={3}
            value={datos.mensaje}
            onChange={(e) => setDatos({ ...datos, mensaje: e.target.value })}
            placeholder="Mensaje para las familias..."
            className="w-full px-3 py-2 border border-slate-300 rounded-xl"
          />
        </div>
      </div>

      {/* Carga de 2 imágenes completas */}
      <div className="space-y-3">
        <p className="text-xs font-black uppercase tracking-wider text-slate-700">
          2 Imágenes del Tríptico (Exterior e Interior • WebP)
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {imagenes.map((imgItem, idx) => (
            <div
              key={idx}
              className="border border-slate-200 rounded-2xl p-3 bg-slate-50 space-y-2"
            >
              <p className="text-xs font-bold text-slate-800">{imgItem.etiqueta}</p>
              <div className="h-52 w-full rounded-xl overflow-hidden bg-slate-900 flex items-center justify-center">
                {imgItem.preview ? (
                  <img
                    src={imgItem.preview}
                    alt={imgItem.etiqueta}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-[11px] text-slate-400">Sin imagen</span>
                )}
              </div>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleSubirImagen(idx, e)}
                className="block w-full text-[11px]"
              />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}