const MAX_SIDE = 1600;
const MAX_BASE64 = 650_000;

/** Achica la imagen en el navegador: al servidor llega un JPG liviano. */
export async function diplomaToBase64(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const image = new window.Image();
    image.src = url;
    await image.decode().catch(() => {
      throw new Error("Esa imagen no se pudo abrir. Probá con un JPG o PNG.");
    });
    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Tu navegador no pudo preparar la imagen.");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.88, 0.75, 0.6, 0.45]) {
      const base64 = canvas.toDataURL("image/jpeg", quality).split(",")[1];
      if (base64.length <= MAX_BASE64) return base64;
    }
    throw new Error("La imagen pesa demasiado. Probá con una más chica.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
