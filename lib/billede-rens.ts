// P57: Rens billeder i browseren før upload.
//
// Telefonfotos har skjulte oplysninger i filen (EXIF): GPS-placering, tidspunkt,
// telefonmodel osv. Vi tegner billedet om på et canvas og gemmer et nyt billede
// ud fra pixlerne - så følger INGEN af de skjulte oplysninger med.
//
// Orientering: telefonen gemmer ofte billedet "liggende" + et EXIF-flag om at det
// skal drejes. Vi beder browseren om at dreje efter flaget, FØR der tegnes, så
// det rensede billede vender rigtigt (og ikke behøver flaget mere).
//
// GIF tegnes IKKE om (canvas ville dræbe animationen); GIF-formatet har ikke
// EXIF, så der er intet kamera-metadata at fjerne.
//
// Kan billedet ikke læses, kaster vi - så uploades originalen ALDRIG urenset.

export const RENS_MAKS_PX = 2560; // længste side efter rensning (store fotos skaleres ned)
export const RENS_KVALITET = 0.9; // JPEG/WebP-kvalitet

type Kilde = { billede: CanvasImageSource; b: number; h: number; luk: () => void };

// Læs billedet med orienteringen anvendt. Først createImageBitmap med eksplicit
// 'from-image'; ældre browsere, der ikke kender valget, falder tilbage til et
// <img>-element (som også drejer efter EXIF i alle nyere browsere).
async function dekod(fil: Blob): Promise<Kilde> {
  try {
    const bmp = await createImageBitmap(fil, { imageOrientation: 'from-image' });
    return { billede: bmp, b: bmp.width, h: bmp.height, luk: () => bmp.close?.() };
  } catch {
    /* prøv <img> nedenfor */
  }
  const url = URL.createObjectURL(fil);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    if (!img.naturalWidth || !img.naturalHeight) throw new Error('billede-tomt');
    return {
      billede: img,
      b: img.naturalWidth,
      h: img.naturalHeight,
      luk: () => URL.revokeObjectURL(url),
    };
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
}

function tilBlob(canvas: HTMLCanvasElement, type: string, kvalitet: number) {
  return new Promise<Blob | null>((res) => canvas.toBlob(res, type, kvalitet));
}

const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

export type RensetBillede = { blob: Blob; type: string; ext: string };

// Generel rensning til forum, meldinger og beskeder: samme format som originalen
// (JPEG -> JPEG, PNG -> PNG så gennemsigtighed bevares, WebP -> WebP), samme
// udsnit, kun skaleret ned hvis længste side er over RENS_MAKS_PX.
export async function rensBillede(fil: File, maksBytes?: number): Promise<RensetBillede> {
  if (fil.type === 'image/gif') return { blob: fil, type: fil.type, ext: 'gif' };

  const k = await dekod(fil);
  try {
    const skala = Math.min(1, RENS_MAKS_PX / Math.max(k.b, k.h));
    const b = Math.max(1, Math.round(k.b * skala));
    const h = Math.max(1, Math.round(k.h * skala));
    const canvas = document.createElement('canvas');
    canvas.width = b;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas-2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(k.billede, 0, 0, b, h);

    const oensket = EXT[fil.type] ? fil.type : 'image/jpeg';
    const blob = await tilBlob(canvas, oensket, RENS_KVALITET);
    if (!blob) throw new Error('canvas-blob');
    // Safari kan ikke lave WebP og giver PNG i stedet - brug det, browseren gav.
    const type = EXT[blob.type] ? blob.type : oensket;
    // Et omtegnet PNG kan blive større end originalen. Bliver det for stort,
    // gemmes det som JPEG på hvid bund i stedet, så uploaden ikke afvises.
    if (maksBytes && blob.size > maksBytes && type !== 'image/jpeg') {
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, b, h);
      const jpg = await tilBlob(canvas, 'image/jpeg', RENS_KVALITET);
      if (jpg) return { blob: jpg, type: 'image/jpeg', ext: 'jpg' };
    }
    return { blob, type, ext: EXT[type] };
  } finally {
    k.luk();
  }
}

// Profilbillede: center-beskåret kvadrat på `side` px som JPEG (samme resultat
// som før P57, nu med samme orienterings-sikre læsning).
export async function kvadratJpeg(fil: File, side: number, kvalitet: number): Promise<Blob> {
  const k = await dekod(fil);
  try {
    const s = Math.min(k.b, k.h);
    const sx = (k.b - s) / 2;
    const sy = (k.h - s) / 2;
    const canvas = document.createElement('canvas');
    canvas.width = side;
    canvas.height = side;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas-2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(k.billede, sx, sy, s, s, 0, 0, side, side);
    const blob = await tilBlob(canvas, 'image/jpeg', kvalitet);
    if (!blob) throw new Error('canvas-blob');
    return blob;
  } finally {
    k.luk();
  }
}
