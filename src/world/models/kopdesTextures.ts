import * as THREE from "three";

const texCache = new Map<string, THREE.CanvasTexture>();

/** Draws the stylized KDMP emblem (house + "K" silhouette + waving Merah Putih flag + base bar). */
function drawKdmpEmblem(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);

  // Waving Merah Putih flag above roof peak
  ctx.fillStyle = "#c81e1e";
  ctx.beginPath();
  ctx.moveTo(0, -108);
  ctx.quadraticCurveTo(22, -118, 46, -108);
  ctx.lineTo(46, -90);
  ctx.quadraticCurveTo(22, -100, 0, -90);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(0, -90);
  ctx.quadraticCurveTo(22, -100, 46, -90);
  ctx.lineTo(46, -73);
  ctx.quadraticCurveTo(22, -83, 0, -73);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Flagpole
  ctx.strokeStyle = "#1d4f91";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, -112);
  ctx.lineTo(0, -58);
  ctx.stroke();

  // House gable roof in red
  ctx.fillStyle = "#c81e1e";
  ctx.beginPath();
  ctx.moveTo(-78, -8);
  ctx.lineTo(0, -64);
  ctx.lineTo(78, -8);
  ctx.lineTo(62, -8);
  ctx.lineTo(0, -50);
  ctx.lineTo(-62, -8);
  ctx.closePath();
  ctx.fill();

  // Bold "K" integrated inside house frame (red stem + blue arms)
  ctx.fillStyle = "#b91c1c";
  ctx.fillRect(-46, -8, 22, 68);
  ctx.fillStyle = "#1d4f91";
  ctx.beginPath();
  ctx.moveTo(-24, 24);
  ctx.lineTo(24, -8);
  ctx.lineTo(44, -8);
  ctx.lineTo(-4, 26);
  ctx.lineTo(46, 60);
  ctx.lineTo(22, 60);
  ctx.lineTo(-24, 28);
  ctx.closePath();
  ctx.fill();

  // Horizontal blue stability bar underneath
  ctx.fillStyle = "#1d4f91";
  ctx.fillRect(-74, 66, 148, 9);
  ctx.fillStyle = "#c81e1e";
  ctx.fillRect(-74, 77, 148, 6);

  ctx.restore();
}

/** Square wall sign for the iconic Grid 7–8 facade block matching KMP.A.01.03. */
export function getKopdesLogoTexture(): THREE.CanvasTexture {
  const key = "kopdes_logo_wall";
  if (texCache.has(key)) return texCache.get(key)!;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#f8f7f3";
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = "#1d4f91";
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, 484, 484);

  // Subtle top & bottom KDMP accent strips
  ctx.fillStyle = "#c81e1e";
  ctx.fillRect(21, 21, 470, 26);
  ctx.fillStyle = "#c81e1e";
  ctx.fillRect(21, 465, 470, 26);

  drawKdmpEmblem(ctx, 256, 185, 1.38);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#b91c1c";
  ctx.font = "900 58px system-ui, Arial, sans-serif";
  ctx.fillText("KOPDES", 256, 344);
  ctx.fillStyle = "#1d4f91";
  ctx.font = "800 38px system-ui, Arial, sans-serif";
  ctx.fillText("MERAH PUTIH", 256, 396);
  ctx.fillStyle = "#334155";
  ctx.font = "700 26px system-ui, Arial, sans-serif";
  ctx.fillText("DESA RONGAWI", 256, 438);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  texCache.set(key, tex);
  return tex;
}

/**
 * Wide official horizontal banner mounted above the Grid 1–7 canopy:
 * Top half Red, Bottom half White (1:1 ratio), surrounded by a Blue border.
 */
export function getKopdesBannerTexture(): THREE.CanvasTexture {
  const key = "kopdes_banner_wide";
  if (texCache.has(key)) return texCache.get(key)!;
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 224;
  const ctx = c.getContext("2d")!;

  // Top half Red / Bottom half White
  ctx.fillStyle = "#c81e1e";
  ctx.fillRect(0, 0, 1024, 112);
  ctx.fillStyle = "#f9f8f4";
  ctx.fillRect(0, 112, 1024, 112);

  // Official Blue outer frame border
  ctx.strokeStyle = "#1d4f91";
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, 1006, 206);

  // White card holding emblem on the left side
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(28, 26, 152, 172);
  drawKdmpEmblem(ctx, 104, 112, 0.72);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 44px system-ui, Arial, sans-serif";
  ctx.fillText("KOPERASI DESA MERAH PUTIH", 590, 66);

  ctx.fillStyle = "#b91c1c";
  ctx.font = "800 32px system-ui, Arial, sans-serif";
  ctx.fillText("DESA RONGAWI  •  KEC. RONGAWI", 590, 146);

  ctx.fillStyle = "#1d4f91";
  ctx.font = "700 20px system-ui, Arial, sans-serif";
  ctx.fillText("SEMBAKO  •  PUPUK & ALAT  •  APOTEK  •  SIMPAN PINJAM  •  KLINIK", 590, 185);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  texCache.set(key, tex);
  return tex;
}

/** Crisp interior zone plaque (e.g. "KASIR", "APOTEK", "SIMPAN PINJAM", "R. PRAKTEK"). */
export function getKopdesRoomSignTexture(
  label: string,
  bg = "#b91c1c",
  fg = "#ffffff",
): THREE.CanvasTexture {
  const key = `kopdes_room_${label}_${bg}_${fg}`;
  if (texCache.has(key)) return texCache.get(key)!;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = fg;
  ctx.font = "bold 28px system-ui, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 128, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}
