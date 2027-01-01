import { create } from "qrcode";

export default function Qr({ text, label, className }) {
  const { modules } = create(text, { errorCorrectionLevel: "M" });
  let d = "";
  for (let y = 0; y < modules.size; y++)
    for (let x = 0; x < modules.size; x++) if (modules.get(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return (
    <svg viewBox={`-3 -3 ${modules.size + 6} ${modules.size + 6}`} role="img" aria-label={label} className={className} shapeRendering="crispEdges">
      <rect x="-3" y="-3" width="100%" height="100%" fill="#fff" />
      <path d={d} fill="#30180a" />
    </svg>
  );
}
