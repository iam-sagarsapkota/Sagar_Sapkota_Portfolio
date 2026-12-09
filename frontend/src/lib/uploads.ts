/** Client-side upload helpers: keep uploads under the server's 5 MB limit. */

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // matches the backend and nginx limits
const MAX_EDGE = 2048; // px; plenty for a portfolio, keeps phone photos small

/**
 * Optionally center-crops to an aspect ratio, scales the longest edge down to MAX_EDGE
 * and re-encodes as WebP. The server stores WebP anyway, so this loses nothing; PNG
 * re-encoding used to turn a 4 MB phone photo into an 18 MB upload.
 */
export async function prepareImage(file: File, aspect: number): Promise<File> {
  const bmp = await createImageBitmap(file);
  let sw = bmp.width;
  let sh = bmp.height;
  if (aspect) {
    sh = Math.round(sw / aspect);
    if (sh > bmp.height) {
      sh = bmp.height;
      sw = Math.round(sh * aspect);
    }
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(sw, sh));
  if (!aspect && scale === 1 && file.size <= MAX_UPLOAD_BYTES) {
    bmp.close();
    return file; // already fine: send the original untouched
  }
  const w = Math.max(1, Math.round(sw * scale));
  const h = Math.max(1, Math.round(sh * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas
    .getContext("2d")!
    .drawImage(bmp, (bmp.width - sw) / 2, (bmp.height - sh) / 2, sw, sh, 0, 0, w, h);
  bmp.close();
  const blob = await new Promise<Blob>((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("resize failed"))), "image/webp", 0.88),
  );
  return new File([blob], file.name.replace(/\.\w+$/, "") + ".webp", { type: "image/webp" });
}

export function sizeError(file: File): string | null {
  if (file.size <= MAX_UPLOAD_BYTES) return null;
  const mb = (file.size / (1024 * 1024)).toFixed(1);
  return `This file is ${mb} MB. The limit is 5 MB: choose a smaller file.`;
}
