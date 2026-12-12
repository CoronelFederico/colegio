"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

const DOC_INVITACION = doc(db, "colacion_invitaciones", "principal");

const IMAGENES_INICIALES = [
  { etiqueta: "Imagen 1 — Cara Exterior", preview: "", url: "", kb: 0 },
  { etiqueta: "Imagen 2 — Cara Interior", preview: "", url: "", kb: 0 },
  { etiqueta: "Imagen 3 — Fondo Sección Tarjeta", preview: "", url: "", kb: 0 },
  { etiqueta: "Imagen 4 — Fondo Sección Cards", preview: "", url: "", kb: 0 },
];

function estimarKbDataUrl(dataUrl) {
  if (!dataUrl || typeof dataUrl !== "string") return 0;
  const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
  return Math.round((base64.length * 3) / 4 / 1024);
}

export default function CargaDatosInvitacion() {
  const router = useRouter();

  const subcoleccionCarrusel = useMemo(
    () => collection(db, "colacion_invitaciones", "principal", "carrusel"),
    []
  );

  const [datos, setDatos] = useState({
    titulo: "Acto de Colación",
    promocion: "Promoción 2026",
    fecha: "",
    hora: "",
    lugar: "",
    mensaje: "",
  });

  const [imagenes, setImagenes] = useState(IMAGENES_INICIALES);
  // Cada ítem: { id, titulo, preview, url, kb, guardada, subiendo }
  const [fotosCarrusel, setFotosCarrusel] = useState([]);
  const [aviso, setAviso] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [guardando, setGuardando] = useState(false);

  // Cargar datos principales y fotos de la subcolección carrusel
  useEffect(() => {
    let activo = true;

    async function cargarTodo() {
      try {
        const snap = await getDoc(DOC_INVITACION);
        if (snap.exists() && activo) {
          const data = snap.data();
          const {
            imagenExterior,
            imagenInterior,
            imagenFondoTarjeta,
            imagenFondoCards,
            caras,
            carrusel,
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
          const fondoTarjetaUrl = imagenFondoTarjeta || "";
          const fondoCardsUrl = imagenFondoCards || "";

          setImagenes([
            {
              etiqueta: "Imagen 1 — Cara Exterior",
              preview: extUrl,
              url: extUrl,
              kb: estimarKbDataUrl(extUrl),
            },
            {
              etiqueta: "Imagen 2 — Cara Interior",
              preview: intUrl,
              url: intUrl,
              kb: estimarKbDataUrl(intUrl),
            },
            {
              etiqueta: "Imagen 3 — Fondo Sección Tarjeta",
              preview: fondoTarjetaUrl,
              url: fondoTarjetaUrl,
              kb: estimarKbDataUrl(fondoTarjetaUrl),
            },
            {
              etiqueta: "Imagen 4 — Fondo Sección Cards",
              preview: fondoCardsUrl,
              url: fondoCardsUrl,
              kb: estimarKbDataUrl(fondoCardsUrl),
            },
          ]);
        }

        const snapCarrusel = await getDocs(subcoleccionCarrusel);
        if (activo) {
          const desdeSub = snapCarrusel.docs.map((d, idx) => {
            const item = d.data();
            const imgSrc = item?.url || "";
            return {
              id: item?.id || d.id,
              titulo: item?.titulo || `Foto ${idx + 1}`,
              preview: imgSrc,
              url: imgSrc,
              kb: estimarKbDataUrl(imgSrc),
              guardada: Boolean(imgSrc),
              subiendo: false,
            };
          });
          setFotosCarrusel(desdeSub);
        }
      } catch (err) {
        console.error("Error leyendo invitación:", err);
      }
    }

    cargarTodo();
    return () => {
      activo = false;
    };
  }, [subcoleccionCarrusel]);

const convertirAWebpLiviana = (
  file,
  maxKb = 320,
  maxAncho = 800,
  calidad = 0.68
) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const ancho = img.width > maxAncho ? maxAncho : img.width;
        const alto =
          img.width > maxAncho
            ? Math.round((img.height * maxAncho) / img.width)
            : img.height;

        const canvas = document.createElement("canvas");
        canvas.width = ancho;
        canvas.height = alto;
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, ancho, alto);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              return reject(new Error("El navegador no pudo generar WebP"));
            }
            const kb = Math.round(blob.size / 1024);
            if (kb > maxKb) {
              return reject(
                new Error(
                  `La imagen pesa ${kb} KB y supera el límite seguro de ${maxKb} KB. Elegí una imagen con menor tamaño o menos detalle.`
                )
              );
            }
            const r2 = new FileReader();
            r2.onload = () =>
              resolve({
                dataUrl: r2.result,
                kb,
              });
            r2.onerror = () => reject(new Error("Error leyendo WebP"));
            r2.readAsDataURL(blob);
          },
          "image/webp",
          calidad
        );
      };
      img.onerror = () => reject(new Error("No se pudo cargar la imagen"));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error("No se pudo leer el archivo"));
    reader.readAsDataURL(file);
  });

const handleSubirImagenPrincipal = async (indice, e) => {
  const archivo = e.target.files?.[0];
  e.target.value = "";
  if (!archivo) return;

  setErrorMsg("");
  setAviso("");

  const esTriptico = indice < 2;
  const maxKb = 450;
  const maxAncho = esTriptico ? 1600 : 1280;
  const calidad = esTriptico ? 0.88 : 0.85;

  try {
    const webp = await convertirAWebpLiviana(
      archivo,
      maxKb,
      maxAncho,
      calidad
    );
    setImagenes((prev) =>
      prev.map((item, i) =>
        i === indice
          ? {
              ...item,
              preview: webp.dataUrl,
              url: webp.dataUrl,
              kb: webp.kb,
            }
          : item
      )
    );
    setAviso(
      `${imagenes[indice]?.etiqueta || `Imagen ${indice + 1}`} lista en WebP (${webp.kb} KB). Tocá "Guardar en Firebase".`
    );
  } catch (err) {
    console.error(err);
    setErrorMsg(err.message || "Error al procesar la imagen.");
  }
};

  const handleGuardarFirebase = async (e) => {
    e.preventDefault();
    setGuardando(true);
    setErrorMsg("");
    setAviso("");

    try {
      const extData = imagenes[0]?.url || "";
      const intData = imagenes[1]?.url || "";
      const fondoTarjetaData = imagenes[2]?.url || "";
      const fondoCardsData = imagenes[3]?.url || "";

      const payload = {
        ...datos,
        imagenExterior: extData,
        imagenInterior: intData,
        imagenFondoTarjeta: fondoTarjetaData,
        imagenFondoCards: fondoCardsData,
        actualizadoEn: serverTimestamp(),
      };

      const bytesEstimados = new Blob([JSON.stringify(payload)]).size;
      if (bytesEstimados > 950_000) {
        throw new Error(
          `El documento principal pesa ~${Math.round(
            bytesEstimados / 1024
          )} KB y se acerca al límite de 1 MB de Firestore. Usá imágenes más livianas.`
        );
      }

      await setDoc(DOC_INVITACION, payload, { merge: true });
      setAviso(
        "¡Datos y las 4 imágenes guardados en Firestore!"
      );
    } catch (err) {
      console.error("Error guardando en Firebase:", err);
      setErrorMsg(err?.message || "Error al guardar en Firestore.");
    } finally {
      setGuardando(false);
    }
  };

  const handleNuevoSlotCarrusel = () => {
    setErrorMsg("");
    setAviso("");
    setFotosCarrusel((prev) => [
      ...prev,
      {
        id: `foto_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        titulo: `Foto ${prev.length + 1}`,
        preview: "",
        url: "",
        kb: 0,
        guardada: false,
        subiendo: false,
      },
    ]);
  };

  const handleSeleccionarFotoCarrusel = async (idSlot, e) => {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (!archivo) return;

    setErrorMsg("");
    setAviso("");

    try {
      const webp = await convertirAWebpLiviana(archivo, 380, 720);
      const nombreSinExt = archivo.name.replace(/\.[^/.]+$/, "");

      setFotosCarrusel((prev) =>
        prev.map((item) =>
          item.id === idSlot
            ? {
                ...item,
                titulo: item.titulo || nombreSinExt || "Foto del carrusel",
                preview: webp.dataUrl,
                kb: webp.kb,
                guardada: false,
              }
            : item
        )
      );
      setAviso(
        `Imagen lista en WebP (${webp.kb} KB). Tocá "Subir esta imagen" en su tarjeta.`
      );
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || "Error al procesar la imagen.");
    }
  };

  const handleSubirUnaImagenCarrusel = async (idSlot) => {
    const objetivo = fotosCarrusel.find((f) => f.id === idSlot);
    if (!objetivo) return;

    if (!objetivo.preview) {
      setErrorMsg("Primero elegí una foto en este espacio.");
      return;
    }

    setErrorMsg("");
    setAviso("");
    setFotosCarrusel((prev) =>
      prev.map((f) => (f.id === idSlot ? { ...f, subiendo: true } : f))
    );

    try {
      const refFoto = doc(subcoleccionCarrusel, objetivo.id);
      await setDoc(refFoto, {
        id: objetivo.id,
        titulo: objetivo.titulo || "Foto del carrusel",
        url: objetivo.preview,
        actualizadoEn: serverTimestamp(),
      });

      setFotosCarrusel((prev) =>
        prev.map((f) =>
          f.id === idSlot
            ? {
                ...f,
                url: objetivo.preview,
                guardada: true,
                subiendo: false,
              }
            : f
        )
      );
      setAviso(`"${objetivo.titulo || "Foto"}" guardada en el carrusel.`);
    } catch (err) {
      console.error("Error guardando foto del carrusel:", err);
      setErrorMsg(
        err?.message || "No se pudo guardar esta imagen en Firestore."
      );
      setFotosCarrusel((prev) =>
        prev.map((f) => (f.id === idSlot ? { ...f, subiendo: false } : f))
      );
    }
  };

  const handleQuitarFotoCarrusel = async (foto) => {
    setErrorMsg("");
    setAviso("");
    setFotosCarrusel((prev) => prev.filter((f) => f.id !== foto.id));

    if (foto.guardada || foto.url) {
      try {
        await deleteDoc(doc(subcoleccionCarrusel, foto.id));
        setAviso(`"${foto.titulo || "Foto"}" eliminada del carrusel.`);
      } catch (err) {
        console.error("Error eliminando foto del carrusel:", err);
        setErrorMsg(
          "Se quitó de la pantalla, pero revisá la conexión con Firestore."
        );
      }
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
            Guardá los datos y las 4 imágenes (Exterior, Interior, Fondo Sección Tarjeta y Fondo Sección Cards) en el documento principal, y subí las fotos del carrusel de a una.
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

      {/* Datos del acto */}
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

      {/* 4 Imágenes principales */}
      <div className="space-y-3">
        <p className="text-xs font-black uppercase tracking-wider text-slate-700">
          4 Imágenes Principales (Tríptico y Fondos de Secciones • WebP liviano)
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {imagenes.map((imgItem, idx) => (
            <div
              key={idx}
              className="border border-slate-200 rounded-2xl p-3 bg-slate-50 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-800">
                  {imgItem.etiqueta}
                </p>
                {imgItem.kb > 0 && (
                  <span className="text-[11px] font-semibold text-slate-500 shrink-0">
                    ~{imgItem.kb} KB
                  </span>
                )}
              </div>
              <div className="h-44 w-full rounded-xl overflow-hidden bg-slate-900 flex items-center justify-center">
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
                onChange={(e) => handleSubirImagenPrincipal(idx, e)}
                className="block w-full text-[11px]"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Carrusel: carga individual con su propio botón por imagen */}
      <div className="space-y-3 pt-2 border-t border-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-slate-700">
              Carrusel de Promoción ({fotosCarrusel.length})
            </p>
            <p className="text-[11px] text-slate-500">
              Agregá una foto y subila con su propio botón sin depender de las demás.
            </p>
          </div>

          <button
            type="button"
            onClick={handleNuevoSlotCarrusel}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-900 hover:bg-blue-800 text-white transition cursor-pointer"
          >
            + Nueva imagen para el carrusel
          </button>
        </div>

        {fotosCarrusel.length === 0 ? (
          <div className="border border-dashed border-slate-300 rounded-2xl p-5 text-center text-xs text-slate-500 bg-slate-50/70">
            Tocá &ldquo;+ Nueva imagen para el carrusel&rdquo; para agregar una foto de a una.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {fotosCarrusel.map((foto, idx) => (
              <div
                key={foto.id}
                className="border border-slate-200 rounded-2xl p-3 bg-slate-50 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-700">
                    Imagen #{idx + 1}{" "}
                    {foto.guardada ? (
                      <span className="text-emerald-700">• Guardada</span>
                    ) : foto.preview ? (
                      <span className="text-amber-700">• Lista para subir</span>
                    ) : null}
                    {foto.kb > 0 ? ` (${foto.kb} KB)` : ""}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleQuitarFotoCarrusel(foto)}
                    className="text-[11px] font-bold text-rose-600 hover:text-rose-700 cursor-pointer"
                  >
                    Quitar
                  </button>
                </div>

                <div className="h-36 w-full rounded-xl overflow-hidden bg-slate-900 flex items-center justify-center">
                  {foto.preview ? (
                    <img
                      src={foto.preview}
                      alt={foto.titulo}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-[11px] text-slate-400">
                      Elegí una foto abajo
                    </span>
                  )}
                </div>

                <input
                  type="text"
                  value={foto.titulo}
                  onChange={(e) =>
                    setFotosCarrusel((prev) =>
                      prev.map((item) =>
                        item.id === foto.id
                          ? { ...item, titulo: e.target.value, guardada: false }
                          : item
                      )
                    )
                  }
                  placeholder="Título o epígrafe"
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                />

                <div className="flex items-center justify-between gap-2 pt-1">
                  <label className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 cursor-pointer">
                    Elegir foto
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => handleSeleccionarFotoCarrusel(foto.id, e)}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    disabled={foto.subiendo || !foto.preview}
                    onClick={() => handleSubirUnaImagenCarrusel(foto.id)}
                    className="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer disabled:opacity-50"
                  >
                    {foto.subiendo ? "Subiendo..." : "Subir esta imagen"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </form>
  );
}