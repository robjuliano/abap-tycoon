import { useEffect, useRef, useState } from 'react';
import { coworkHotspotAt, drawCowork } from '../game/scenes/cowork-scene';
import { drawOffice, hotspotAt, type Hotspot, type SceneView } from '../game/scenes/office-scene';
import { H, W } from '../game/objects/iso';
import { audio } from '../services/audio';

export function OfficeCanvas({ view, labels, onPick }: { view: SceneView; labels?: Partial<Record<Hotspot, string>>; onPick?: (id: Hotspot) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const hoverRef = useRef<Hotspot | null>(null);
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null);

  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!;
    let raf = 0; let clock = 0; let last = performance.now(); let lastKey = 0;
    const loop = (now: number) => {
      const v = viewRef.current;
      // Com o jogo pausado o escritório respira devagar.
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      clock += dt * (v.speed ? Math.min(2, 0.8 + v.speed * 0.2) : 0.25);
      if (v.anim === 'type' && v.speed && now - lastKey > 130 + Math.random() * 260) { lastKey = now; audio.key(); }
      (v.place === 'office' ? drawCowork : drawOffice)(ctx, v, clock, hoverRef.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const locate = (e: React.MouseEvent) => {
    const el = canvas.current!;
    const r = el.getBoundingClientRect();
    // object-fit: contain → desconta as faixas laterais.
    const scale = Math.min(r.width / W, r.height / H);
    const x = (e.clientX - r.left - (r.width - W * scale) / 2) / scale;
    const y = (e.clientY - r.top - (r.height - H * scale) / 2) / scale;
    const v = viewRef.current;
    return { id: v.place === 'office' ? coworkHotspotAt(x, y, v) : hotspotAt(x, y, v), x: e.clientX - r.left, y: e.clientY - r.top };
  };
  return (
    <div className="relative h-full w-full">
      <canvas
        ref={canvas} width={W} height={H} className="office" style={{ cursor: tip ? 'pointer' : 'default' }}
        onMouseMove={onPick ? (e) => { const h = locate(e); hoverRef.current = h.id; setTip(h.id ? { text: labels?.[h.id] ?? '', x: h.x, y: h.y } : null); } : undefined}
        onMouseLeave={() => { hoverRef.current = null; setTip(null); }}
        onClick={(e) => { const h = locate(e); if (h.id) onPick?.(h.id); }}
      />
      {tip?.text && <div className="tooltip" style={{ left: tip.x + 14, top: tip.y + 10 }}>{tip.text}</div>}
    </div>
  );
}
