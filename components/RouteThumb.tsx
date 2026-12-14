/** Tiny SVG drawing of a run route (no map tiles needed) */
export function RouteThumb({ path, size = 64 }: { path?: [number, number][]; size?: number }) {
  if (!path || path.length < 2) {
    return <div className="flex items-center justify-center rounded-2xl bg-emerald-500/20 text-2xl" style={{ width: size, height: size }}>🏃</div>;
  }
  const lats = path.map((p) => p[0]);
  const lngs = path.map((p) => p[1]);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  const midLat = ((minLat + maxLat) / 2) * (Math.PI / 180);
  const w = (maxLng - minLng) * Math.cos(midLat) || 1e-6;
  const h = maxLat - minLat || 1e-6;
  const scale = (size - 12) / Math.max(w, h);
  const ox = (size - w * scale) / 2;
  const oy = (size - h * scale) / 2;
  const pts = path
    .map(([lat, lng]) => `${(ox + (lng - minLng) * Math.cos(midLat) * scale).toFixed(1)},${(oy + (maxLat - lat) * scale).toFixed(1)}`)
    .join(" ");
  const [sx, sy] = pts.split(" ")[0].split(",");
  return (
    <svg width={size} height={size} className="shrink-0 rounded-2xl bg-emerald-500/10">
      <polyline points={pts} fill="none" stroke="#f95316" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={sx} cy={sy} r={3.5} fill="#22c55e" />
    </svg>
  );
}
