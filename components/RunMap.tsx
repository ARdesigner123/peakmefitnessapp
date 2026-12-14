"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";

type Props = {
  path: [number, number][];
  position: [number, number] | null;
  follow?: boolean;
};

/** Live GPS map (OpenStreetMap tiles via Leaflet) showing the route and your current location. */
export default function RunMap({ path, position, follow = true }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const line = useRef<L.Polyline | null>(null);
  const dot = useRef<L.CircleMarker | null>(null);
  const halo = useRef<L.Circle | null>(null);
  const start = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { zoomControl: false, attributionControl: true }).setView(position ?? [1.3521, 103.8198], position ? 16 : 11);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m);
    L.control.zoom({ position: "bottomright" }).addTo(m);
    line.current = L.polyline([], { color: "#f95316", weight: 6, opacity: 0.9, lineJoin: "round" }).addTo(m);
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    line.current?.setLatLngs(path);

    if (path.length && !start.current) {
      start.current = L.circleMarker(path[0], { radius: 7, color: "#fff", weight: 3, fillColor: "#22c55e", fillOpacity: 1 }).addTo(m);
    } else if (!path.length && start.current) {
      start.current.remove();
      start.current = null;
    }

    if (position) {
      if (!dot.current) {
        halo.current = L.circle(position, { radius: 20, color: "#38bdf8", weight: 0, fillOpacity: 0.2 }).addTo(m);
        dot.current = L.circleMarker(position, { radius: 9, color: "#fff", weight: 3, fillColor: "#0ea5e9", fillOpacity: 1 }).addTo(m);
        m.setView(position, 16);
      } else {
        dot.current.setLatLng(position);
        halo.current?.setLatLng(position);
        if (follow) m.panTo(position, { animate: true });
      }
    }
  }, [path, position, follow]);

  return <div ref={el} className="run-map" />;
}
