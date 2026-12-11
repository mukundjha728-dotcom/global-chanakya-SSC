export interface PhotoPreset {
  id: "ssc_photo" | "ssc_signature" | "custom";
  label: string;
  widthPx: number;
  heightPx: number;
  minKb: number;
  maxKb: number;
  note: string;
}

/**
 * Common SSC upload presets (based on 3.5cm x 4.5cm photo & 4.0cm x 2.0cm signature at ~100 DPI).
 * Always verify against the current official SSC notice before portal upload.
 */
export const SSC_PHOTO_PRESETS: PhotoPreset[] = [
  {
    id: "ssc_photo",
    label: "SSC Passport Photograph (3.5 × 4.5 cm)",
    widthPx: 275,
    heightPx: 354,
    minKb: 20,
    maxKb: 50,
    note: "Typically 20 KB – 50 KB JPEG in SSC notifications.",
  },
  {
    id: "ssc_signature",
    label: "SSC Signature (4.0 × 2.0 cm)",
    widthPx: 315,
    heightPx: 157,
    minKb: 10,
    maxKb: 20,
    note: "Typically 10 KB – 20 KB JPEG in SSC notifications.",
  },
  {
    id: "custom",
    label: "Custom Dimensions & KB Limit",
    widthPx: 300,
    heightPx: 300,
    minKb: 10,
    maxKb: 50,
    note: "Specify exact pixel dimensions and max KB size.",
  },
];

export interface ResizedImageResult {
  blob: Blob;
  dataUrl: string;
  sizeKb: number;
  widthPx: number;
  heightPx: number;
  qualityUsed: number;
}

/** Resizes and compresses an image completely inside the browser using HTML5 Canvas. */
export async function resizeImageClientSide(params: {
  file: File;
  widthPx: number;
  heightPx: number;
  maxKb: number;
}): Promise<ResizedImageResult> {
  const bitmap = await createImageBitmap(params.file);
  const canvas = document.createElement("canvas");
  canvas.width = params.widthPx;
  canvas.height = params.heightPx;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("Canvas 2D context unavailable.");
  }

  // White background for transparent PNGs converted to JPEG
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, params.widthPx, params.heightPx);

  // Center-crop / cover fit preserving aspect ratio
  const srcRatio = bitmap.width / bitmap.height;
  const dstRatio = params.widthPx / params.heightPx;
  let sx = 0;
  let sy = 0;
  let sw = bitmap.width;
  let sh = bitmap.height;

  if (srcRatio > dstRatio) {
    sw = bitmap.height * dstRatio;
    sx = (bitmap.width - sw) / 2;
  } else if (srcRatio < dstRatio) {
    sh = bitmap.width / dstRatio;
    sy = (bitmap.height - sh) / 2;
  }

  ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, params.widthPx, params.heightPx);
  bitmap.close();

  const targetBytes = params.maxKb * 1024;
  let bestBlob: Blob | null = null;
  let bestQuality = 0.92;

  for (let q = 0.92; q >= 0.2; q -= 0.06) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", Number(q.toFixed(2)))
    );
    if (!blob) continue;
    bestBlob = blob;
    bestQuality = Number(q.toFixed(2));
    if (blob.size <= targetBytes) {
      break;
    }
  }

  if (!bestBlob) {
    throw new Error("Could not encode resized JPEG.");
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed reading blob URL."));
    reader.readAsDataURL(bestBlob);
  });

  return {
    blob: bestBlob,
    dataUrl,
    sizeKb: Number((bestBlob.size / 1024).toFixed(1)),
    widthPx: params.widthPx,
    heightPx: params.heightPx,
    qualityUsed: bestQuality,
  };
}
