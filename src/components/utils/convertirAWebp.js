// src/utils/convertirAWebp.js
"use client";

export async function convertirImagenAWebp(file, { calidad = 0.85, maxAncho = 1600 } = {}) {
  if (!file) throw new Error("No se seleccionó ningún archivo.");

  const tiposPermitidos = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
  if (!tiposPermitidos.includes(file.type.toLowerCase())) {
    throw new Error("Solo se admiten imágenes JPG, PNG o WebP.");
  }

  // Si ya es WebP y no supera el ancho máximo, podemos devolverlo o recomprimirlo suavemente
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const imageEl = new Image();
    imageEl.onload = () => resolve(imageEl);
    imageEl.onerror = () => reject(new Error("No se pudo decodificar la imagen."));
    imageEl.src = dataUrl;
  });

  let ancho = img.naturalWidth || img.width;
  let alto = img.naturalHeight || img.height;

  if (maxAncho && ancho > maxAncho) {
    alto = Math.round((alto * maxAncho) / ancho);
    ancho = maxAncho;
  }

  const canvas = document.createElement("canvas");
  canvas.width = ancho;
  canvas.height = alto;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo inicializar el lienzo de conversión.");

  ctx.drawImage(img, 0, 0, ancho, alto);

  const blobWebp = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Falló la conversión a formato WebP."));
      },
      "image/webp",
      calidad
    );
  });

  const nombreBase = (file.name || "imagen").replace(/\.[^/.]+$/, "");
  const archivoWebp = new File([blobWebp], `${nombreBase}.webp`, {
    type: "image/webp",
    lastModified: Date.now(),
  });

  const base64Webp = await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error("Error al generar vista previa WebP."));
    r.readAsDataURL(blobWebp);
  });

  return {
    file: archivoWebp,
    blob: blobWebp,
    dataUrl: base64Webp,
    nombre: archivoWebp.name,
    formato: "image/webp",
    pesoOriginalKb: Math.round(file.size / 1024),
    pesoWebpKb: Math.round(blobWebp.size / 1024),
  };
}