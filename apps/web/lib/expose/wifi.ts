import qrcode from "qrcode-generator";

/** Escape a value for the Wi-Fi QR payload (backslash, semicolon, comma, colon and quote are special). */
function esc(v: string): string {
  return v.replace(/([\;,:"])/g, "\\$1");
}

/** The payload phones read to join a network ("WIFI:T:WPA;S:<name>;P:<password>;;"). */
export function wifiPayload(name: string, password: string | null): string {
  return password ? `WIFI:T:WPA;S:${esc(name)};P:${esc(password)};;` : `WIFI:T:nopass;S:${esc(name)};;`;
}

/** QR code of `text` as an SVG path (one unit per module, quiet zone not included) and its size in modules. */
export function qrPath(text: string): { d: string; size: number } {
  const qr = qrcode(0, "M");
  qr.addData(unescape(encodeURIComponent(text)), "Byte"); // UTF-8 bytes: network names may contain umlauts
  qr.make();
  const n = qr.getModuleCount();
  let d = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  }
  return { d, size: n };
}
