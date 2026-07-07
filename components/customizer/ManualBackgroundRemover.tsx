'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import {
  X,
  Eraser,
  Wand2,
  Undo2,
  RotateCcw,
  Check,
  Brush,
  Droplet,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils/cn';

interface ManualBackgroundRemoverProps {
  /** Imagen origen (data URL o URL). */
  imageSrc: string;
  /** Devuelve el PNG con transparencia aplicada. */
  onApply: (dataUrl: string) => void;
  onClose: () => void;
}

type Tool = 'eraser' | 'restore' | 'wand';

// Resolución máxima de trabajo (lado más largo) para mantener buen rendimiento.
const MAX_WORK_SIZE = 1600;
const MAX_HISTORY = 20;

export default function ManualBackgroundRemover({
  imageSrc,
  onApply,
  onClose,
}: ManualBackgroundRemoverProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const origCanvasRef = useRef<HTMLCanvasElement | null>(null); // imagen original completa
  const historyRef = useRef<ImageData[]>([]);
  const isDrawingRef = useRef(false);

  const [tool, setTool] = useState<Tool>('eraser');
  const [brushSize, setBrushSize] = useState(40);
  const [tolerance, setTolerance] = useState(30);
  const [loading, setLoading] = useState(true);
  const [canUndo, setCanUndo] = useState(false);

  // ---- Utilidades de historial ----
  const pushHistory = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
    historyRef.current.push(snapshot);
    if (historyRef.current.length > MAX_HISTORY) historyRef.current.shift();
    setCanUndo(historyRef.current.length > 0);
  }, []);

  const undo = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const prev = historyRef.current.pop();
    if (prev) {
      ctx.putImageData(prev, 0, 0);
      setCanUndo(historyRef.current.length > 0);
    }
  }, []);

  const resetAll = useCallback(() => {
    const canvas = canvasRef.current;
    const orig = origCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !orig) return;
    pushHistory();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(orig, 0, 0);
  }, [pushHistory]);

  // ---- Carga inicial de la imagen ----
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      // Escalar a la resolución de trabajo.
      let w = img.naturalWidth;
      let h = img.naturalHeight;
      const longest = Math.max(w, h);
      if (longest > MAX_WORK_SIZE) {
        const scale = MAX_WORK_SIZE / longest;
        w = Math.round(w * scale);
        h = Math.round(h * scale);
      }

      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      // Guardar copia original para la herramienta "restaurar".
      const orig = document.createElement('canvas');
      orig.width = w;
      orig.height = h;
      const octx = orig.getContext('2d');
      octx?.drawImage(canvas, 0, 0);
      origCanvasRef.current = orig;

      historyRef.current = [];
      setCanUndo(false);
      setLoading(false);
    };
    img.onerror = () => setLoading(false);
    img.src = imageSrc;
  }, [imageSrc]);

  // ---- Conversión de coordenadas de puntero a píxeles del canvas ----
  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  // ---- Pincel (borrar / restaurar) ----
  const applyBrush = (x: number, y: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    // El radio se define en px de canvas: escalamos el tamaño elegido.
    const radius = (brushSize / 2) * (canvas.width / (canvas.getBoundingClientRect().width || canvas.width));

    if (tool === 'eraser') {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (tool === 'restore') {
      const orig = origCanvasRef.current;
      if (!orig) return;
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(orig, 0, 0);
      ctx.restore();
    }
  };

  // ---- Varita mágica (flood fill por color desde el punto) ----
  const magicWand = (startX: number, startY: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const sx = Math.floor(startX);
    const sy = Math.floor(startY);
    if (sx < 0 || sy < 0 || sx >= w || sy >= h) return;

    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const startIdx = (sy * w + sx) * 4;
    const tr = data[startIdx];
    const tg = data[startIdx + 1];
    const tb = data[startIdx + 2];

    // Tolerancia 0-100 -> distancia de color al cuadrado.
    const tol = (tolerance / 100) * 442; // 442 ≈ máx distancia euclídea RGB
    const tolSq = tol * tol;

    const visited = new Uint8Array(w * h);
    const stack: number[] = [sy * w + sx];

    while (stack.length) {
      const p = stack.pop()!;
      if (visited[p]) continue;
      visited[p] = 1;

      const idx = p * 4;
      const dr = data[idx] - tr;
      const dg = data[idx + 1] - tg;
      const db = data[idx + 2] - tb;
      const distSq = dr * dr + dg * dg + db * db;
      if (distSq > tolSq) continue;

      // Marcar transparente.
      data[idx + 3] = 0;

      const px = p % w;
      const py = (p / w) | 0;
      if (px > 0) stack.push(p - 1);
      if (px < w - 1) stack.push(p + 1);
      if (py > 0) stack.push(p - w);
      if (py < h - 1) stack.push(p + w);
    }

    ctx.putImageData(imgData, 0, 0);
  };

  // ---- Manejadores de puntero ----
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (loading) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pushHistory();
    const { x, y } = getCanvasPoint(e);
    if (tool === 'wand') {
      magicWand(x, y);
      return;
    }
    isDrawingRef.current = true;
    applyBrush(x, y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || tool === 'wand') return;
    const { x, y } = getCanvasPoint(e);
    applyBrush(x, y);
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
  };

  // ---- Aplicar resultado ----
  const handleApply = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onApply(canvas.toDataURL('image/png'));
  };

  // Cerrar con Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') undo();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, undo]);

  const tools: { id: Tool; label: string; icon: React.ReactNode; hint: string }[] = [
    { id: 'eraser', label: 'Borrador', icon: <Eraser size={16} />, hint: 'Borra a mano lo que arrastres' },
    { id: 'wand', label: 'Varita mágica', icon: <Wand2 size={16} />, hint: 'Quita zonas de color similar de un clic' },
    { id: 'restore', label: 'Restaurar', icon: <Brush size={16} />, hint: 'Recupera lo borrado por error' },
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="glass rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col border border-neon-cyan/20">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Eraser className="text-neon-purple" size={20} />
            <h3 className="text-lg font-bold text-foreground">Quitar fondo manual</h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-md hover:bg-dark-lighter text-gray-400 hover:text-red-400 transition-all"
            title="Cerrar (Esc)"
          >
            <X size={20} />
          </button>
        </div>

        {/* Toolbar */}
        <div className="px-5 py-3 border-b border-white/10 flex flex-wrap items-center gap-3">
          {/* Tools */}
          <div className="flex items-center gap-1.5">
            {tools.map((t) => (
              <button
                key={t.id}
                onClick={() => setTool(t.id)}
                title={t.hint}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-all',
                  tool === t.id ? 'bg-neon-cyan text-dark' : 'hover:bg-dark-lighter text-gray-400'
                )}
              >
                {t.icon}
                <span className="hidden sm:inline">{t.label}</span>
              </button>
            ))}
          </div>

          <div className="w-px h-8 bg-dark-accent hidden sm:block" />

          {/* Brush size (eraser/restore) */}
          {(tool === 'eraser' || tool === 'restore') && (
            <label className="flex items-center gap-2 text-xs text-gray-400">
              <Brush size={14} className="text-neon-cyan" />
              Pincel
              <input
                type="range"
                min={5}
                max={150}
                value={brushSize}
                onChange={(e) => setBrushSize(parseInt(e.target.value))}
                className="w-28 accent-neon-cyan"
              />
              <span className="w-8 tabular-nums">{brushSize}</span>
            </label>
          )}

          {/* Tolerance (wand) */}
          {tool === 'wand' && (
            <label className="flex items-center gap-2 text-xs text-gray-400">
              <Droplet size={14} className="text-neon-cyan" />
              Tolerancia
              <input
                type="range"
                min={1}
                max={100}
                value={tolerance}
                onChange={(e) => setTolerance(parseInt(e.target.value))}
                className="w-28 accent-neon-cyan"
              />
              <span className="w-8 tabular-nums">{tolerance}</span>
            </label>
          )}

          <div className="flex-1" />

          <button
            onClick={undo}
            disabled={!canUndo}
            className="flex items-center gap-1.5 px-3 py-2 rounded-md hover:bg-dark-lighter text-gray-400 hover:text-neon-cyan text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            title="Deshacer (Ctrl+Z)"
          >
            <Undo2 size={16} /> <span className="hidden sm:inline">Deshacer</span>
          </button>
          <button
            onClick={resetAll}
            className="flex items-center gap-1.5 px-3 py-2 rounded-md hover:bg-dark-lighter text-gray-400 hover:text-red-400 text-sm transition-all"
            title="Restaurar imagen original"
          >
            <RotateCcw size={16} /> <span className="hidden sm:inline">Reiniciar</span>
          </button>
        </div>

        {/* Canvas area */}
        <div className="flex-1 overflow-auto p-5 flex items-center justify-center bg-checkerboard min-h-[300px]">
          {loading && (
            <div className="flex flex-col items-center gap-3 text-gray-400">
              <Loader2 className="animate-spin text-neon-cyan" size={28} />
              <span className="text-sm">Cargando imagen...</span>
            </div>
          )}
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className={cn(
              'max-w-full max-h-[55vh] object-contain rounded-md shadow-2xl touch-none',
              loading && 'hidden',
              tool === 'wand' ? 'cursor-crosshair' : 'cursor-cell'
            )}
            style={{ imageRendering: 'auto' }}
          />
        </div>

        {/* Footer / hint + actions */}
        <div className="px-5 py-4 border-t border-white/10 flex flex-col sm:flex-row items-center gap-3 justify-between">
          <p className="text-xs text-gray-500 text-center sm:text-left">
            {tool === 'wand'
              ? '🪄 Haz clic sobre el fondo para eliminar los colores parecidos. Ajusta la tolerancia si quita de más o de menos.'
              : tool === 'restore'
              ? '🖌️ Pinta sobre las zonas que quieras recuperar.'
              : '🧽 Arrastra sobre las zonas que quieras borrar. Todo ocurre en tu navegador. 🔒'}
          </p>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={onClose}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-md border border-dark-accent text-gray-400 hover:text-foreground hover:border-gray-500 text-sm font-medium transition-all"
            >
              Cancelar
            </button>
            <button
              onClick={handleApply}
              disabled={loading}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-neon-purple text-white hover:bg-neon-purple/90 text-sm font-semibold transition-all shadow-lg shadow-neon-purple/40 disabled:opacity-50"
            >
              <Check size={16} /> Aplicar al lienzo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
