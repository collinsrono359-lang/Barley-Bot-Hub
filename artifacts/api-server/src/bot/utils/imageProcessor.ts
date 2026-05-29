import axios from "axios";

// Dynamic import of sharp (external/native module)
async function getSharp() {
  const sharp = (await import("sharp")).default;
  return sharp;
}

export async function imageToSticker(buffer: Buffer): Promise<Buffer> {
  const sharp = await getSharp();
  return sharp(buffer)
    .resize(512, 512, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 80 })
    .toBuffer();
}

export async function circleSticker(buffer: Buffer): Promise<Buffer> {
  const sharp = await getSharp();
  const img = sharp(buffer).resize(512, 512, { fit: "cover" });
  const meta = await img.metadata();
  const circle = Buffer.from(
    `<svg><circle cx="256" cy="256" r="256"/></svg>`
  );
  return img
    .composite([{ input: circle, blend: "dest-in" }])
    .webp({ quality: 80 })
    .toBuffer();
}

export async function stickerToImage(buffer: Buffer): Promise<Buffer> {
  const sharp = await getSharp();
  return sharp(buffer).png().toBuffer();
}

export async function blurImage(buffer: Buffer, sigma = 5): Promise<Buffer> {
  const sharp = await getSharp();
  return sharp(buffer).blur(sigma).toBuffer();
}

export async function grayscaleImage(buffer: Buffer): Promise<Buffer> {
  const sharp = await getSharp();
  return sharp(buffer).grayscale().toBuffer();
}

export async function invertImage(buffer: Buffer): Promise<Buffer> {
  const sharp = await getSharp();
  return sharp(buffer).negate().toBuffer();
}

export async function flipImage(buffer: Buffer): Promise<Buffer> {
  const sharp = await getSharp();
  return sharp(buffer).flop().toBuffer();
}

export async function flopImage(buffer: Buffer): Promise<Buffer> {
  const sharp = await getSharp();
  return sharp(buffer).flip().toBuffer();
}

export async function rotateImage(buffer: Buffer, degrees: number): Promise<Buffer> {
  const sharp = await getSharp();
  return sharp(buffer).rotate(degrees).toBuffer();
}

export async function resizeImage(buffer: Buffer, w: number, h: number): Promise<Buffer> {
  const sharp = await getSharp();
  return sharp(buffer).resize(w, h).toBuffer();
}

export async function compressImage(buffer: Buffer): Promise<Buffer> {
  const sharp = await getSharp();
  return sharp(buffer).jpeg({ quality: 50 }).toBuffer();
}

export async function brightnessImage(buffer: Buffer, level: number): Promise<Buffer> {
  const sharp = await getSharp();
  return sharp(buffer).modulate({ brightness: level }).toBuffer();
}

export async function sharpenImage(buffer: Buffer): Promise<Buffer> {
  const sharp = await getSharp();
  return sharp(buffer).sharpen().toBuffer();
}

export async function addWatermark(buffer: Buffer, text: string): Promise<Buffer> {
  const sharp = await getSharp();
  const meta = await sharp(buffer).metadata();
  const w = meta.width || 512;
  const h = meta.height || 512;
  const svg = Buffer.from(`
    <svg width="${w}" height="${h}">
      <text x="${w / 2}" y="${h - 20}" text-anchor="middle"
        font-size="30" fill="rgba(255,255,255,0.6)"
        font-family="Arial">${text}</text>
    </svg>
  `);
  return sharp(buffer)
    .composite([{ input: svg, gravity: "south" }])
    .toBuffer();
}

export async function generateTextSticker(text: string): Promise<Buffer> {
  const sharp = await getSharp();
  const fontSize = Math.max(24, Math.min(80, Math.floor(400 / text.length)));
  const svg = Buffer.from(`
    <svg width="512" height="512" xmlns="http://www.w3.org/2000/svg">
      <rect width="512" height="512" fill="#1a1a2e" rx="30"/>
      <text x="256" y="280" text-anchor="middle" dominant-baseline="middle"
        font-size="${fontSize}" fill="#e94560"
        font-family="Arial Black, Arial"
        font-weight="900">${text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</text>
    </svg>
  `);
  return sharp(svg).webp({ quality: 90 }).toBuffer();
}

export async function fetchImageBuffer(url: string): Promise<Buffer> {
  const res = await axios.get<ArrayBuffer>(url, { responseType: "arraybuffer", timeout: 15000 });
  return Buffer.from(res.data);
}

export async function generateColorCard(hex: string): Promise<Buffer> {
  const sharp = await getSharp();
  // Parse hex color
  const r = parseInt(hex.slice(0,2), 16) || 0;
  const g = parseInt(hex.slice(2,4), 16) || 0;
  const b = parseInt(hex.slice(4,6), 16) || 0;
  const textColor = (r*299 + g*587 + b*114) / 1000 > 128 ? "#000000" : "#ffffff";
  const svg = Buffer.from(`
    <svg width="512" height="200" xmlns="http://www.w3.org/2000/svg">
      <rect width="512" height="200" fill="#${hex}"/>
      <text x="256" y="100" text-anchor="middle" dominant-baseline="middle"
        font-size="48" fill="${textColor}" font-family="monospace">#${hex.toUpperCase()}</text>
      <text x="256" y="150" text-anchor="middle"
        font-size="24" fill="${textColor}" font-family="monospace">rgb(${r}, ${g}, ${b})</text>
    </svg>
  `);
  return sharp(svg).png().toBuffer();
}
