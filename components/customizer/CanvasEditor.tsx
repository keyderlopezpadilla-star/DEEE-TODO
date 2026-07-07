'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import {
  Canvas as FabricCanvas,
  FabricText,
  FabricImage,
  Rect,
  Circle,
  Triangle,
  Line,
  filters as fabricFilters,
} from 'fabric';
import {
  Type,
  ImagePlus,
  Palette,
  Shapes,
  Trash2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Move,
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Wand2,
  Eraser,
  Copy as CopyIcon,
  BringToFront,
  SendToBack,
  Loader2,
  Sparkles,
  FlipHorizontal2,
  FlipVertical2,
  Square,
  Circle as CircleIcon,
  Triangle as TriangleIcon,
  Minus,
  SlidersHorizontal,
  Download,
} from 'lucide-react';
import { useCustomizerStore } from '@/lib/stores/customizerStore';
import { removeImageBackground } from '@/lib/utils/backgroundRemoval';
import { cn } from '@/lib/utils/cn';
import ManualBackgroundRemover from './ManualBackgroundRemover';
import PdfImportModal from './PdfImportModal';

const FONTS = [
  'Arial',
  'Georgia',
  'Courier New',
  'Impact',
  'Comic Sans MS',
  'Verdana',
  'Times New Roman',
  'Helvetica',
  'Trebuchet MS',
  'Palatino',
];

const PRESET_COLORS = [
  '#ffffff', '#000000', '#ff007a', '#00f0ff', '#b300ff', '#00ff88',
  '#ff6b35', '#ffd700', '#ff1744', '#2979ff', '#00e676', '#ff9100',
  '#e91e63', '#9c27b0', '#3f51b5', '#009688', '#795548', '#607d8b',
];

// Fondos de producto rápidos
const BG_PRESETS = [
  { label: 'Blanco', value: '#ffffff' },
  { label: 'Negro', value: '#0b0c10' },
  { label: 'Crema', value: '#faf3e0' },
  { label: 'Kraft', value: '#c9a66b' },
  { label: 'Transparente', value: 'transparent' },
];

type ImageFilters = {
  grayscale: boolean;
  invert: boolean;
  sepia: boolean;
  brightness: number; // -1..1
  contrast: number; // -1..1
  saturation: number; // -1..1
};

const DEFAULT_FILTERS: ImageFilters = {
  grayscale: false,
  invert: false,
  sepia: false,
  brightness: 0,
  contrast: 0,
  saturation: 0,
};

export default function CanvasEditor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const fabricRef = useRef<FabricCanvas | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const exportTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    backgroundColor,
    setBackgroundColor,
    setCanvasDataUrl,
    addUploadedFile,
    hasActiveObject,
    activeObjectType,
    setActiveObject,
    isRemovingBg,
    setRemovingBg,
    bgRemovalProgress,
    setBgRemovalProgress,
  } = useCustomizerStore();

  const [activeTab, setActiveTab] = useState<'text' | 'image' | 'shapes' | 'background'>('text');
  const [textOptions, setTextOptions] = useState({
    text: '',
    font: 'Arial',
    color: '#ffffff',
    size: 28,
    bold: false,
    italic: false,
    underline: false,
    align: 'left' as 'left' | 'center' | 'right',
  });
  const [shapeColor, setShapeColor] = useState('#ff007a');
  const [canvasReady, setCanvasReady] = useState(false);
  const [bgError, setBgError] = useState<string | null>(null);

  // Propiedades del objeto seleccionado (para sliders de opacidad/rotación)
  const [objOpacity, setObjOpacity] = useState(100);
  const [objAngle, setObjAngle] = useState(0);
  const [imgFilters, setImgFilters] = useState<ImageFilters>(DEFAULT_FILTERS);
  const [showFilters, setShowFilters] = useState(false);

  // Quitar fondo manual
  const [manualBgSrc, setManualBgSrc] = useState<string | null>(null);

  // Importar PDF
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  // Exportación con debounce
  const scheduleExport = useCallback(() => {
    if (exportTimerRef.current) clearTimeout(exportTimerRef.current);
    exportTimerRef.current = setTimeout(() => {
      if (fabricRef.current) {
        const dataUrl = fabricRef.current.toDataURL({
          format: 'png',
          quality: 1,
          multiplier: 2,
        });
        setCanvasDataUrl(dataUrl);
      }
    }, 250);
  }, [setCanvasDataUrl]);

  const refreshActiveObject = useCallback(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const obj = canvas.getActiveObject();
    if (!obj) {
      setActiveObject(null);
      return;
    }
    // Sincronizar sliders con el objeto seleccionado
    setObjOpacity(Math.round((obj.opacity ?? 1) * 100));
    setObjAngle(Math.round(obj.angle ?? 0));

    if (obj.type === 'text' || obj.type === 'i-text' || obj.type === 'textbox') {
      setActiveObject('text');
    } else if (obj.type === 'image') {
      setActiveObject('image');
    } else {
      setActiveObject('other');
    }
  }, [setActiveObject]);

  const deleteSelected = useCallback(() => {
    if (!fabricRef.current) return;
    const activeObjects = fabricRef.current.getActiveObjects();
    if (activeObjects.length > 0) {
      activeObjects.forEach((obj) => fabricRef.current!.remove(obj));
      fabricRef.current.discardActiveObject();
      fabricRef.current.renderAll();
      setActiveObject(null);
    }
  }, [setActiveObject]);

  // Initialize Fabric.js canvas
  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    const containerWidth = containerRef.current.clientWidth - 32;
    const canvasWidth = Math.min(containerWidth, 560);
    const canvasHeight = Math.round(canvasWidth * 1.2);

    const canvas = new FabricCanvas(canvasRef.current, {
      width: canvasWidth,
      height: canvasHeight,
      backgroundColor: backgroundColor,
      selection: true,
      preserveObjectStacking: true,
    });

    fabricRef.current = canvas;
    setCanvasReady(true);

    const handleChange = () => scheduleExport();
    canvas.on('object:modified', () => {
      refreshActiveObject();
      handleChange();
    });
    canvas.on('object:added', handleChange);
    canvas.on('object:removed', handleChange);
    canvas.on('selection:created', refreshActiveObject);
    canvas.on('selection:updated', refreshActiveObject);
    canvas.on('selection:cleared', () => {
      setActiveObject(null);
      setShowFilters(false);
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const tag = document.activeElement?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          deleteSelected();
        }
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (exportTimerRef.current) clearTimeout(exportTimerRef.current);
      canvas.dispose();
      fabricRef.current = null;
      setCanvasReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (fabricRef.current) {
      fabricRef.current.backgroundColor = backgroundColor === 'transparent' ? '' : backgroundColor;
      fabricRef.current.renderAll();
      scheduleExport();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backgroundColor]);

  const addText = () => {
    if (!fabricRef.current || !textOptions.text.trim()) return;

    const text = new FabricText(textOptions.text, {
      left: 50,
      top: 50,
      fontFamily: textOptions.font,
      fill: textOptions.color,
      fontSize: textOptions.size,
      fontWeight: textOptions.bold ? 'bold' : 'normal',
      fontStyle: textOptions.italic ? 'italic' : 'normal',
      underline: textOptions.underline,
      textAlign: textOptions.align,
    });

    fabricRef.current.add(text);
    fabricRef.current.setActiveObject(text);
    fabricRef.current.renderAll();
    setTextOptions((prev) => ({ ...prev, text: '' }));
  };

  // ===== Formas =====
  const addShape = (kind: 'rect' | 'circle' | 'triangle' | 'line') => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const cx = (canvas.width || 400) / 2;
    const cy = (canvas.height || 400) / 2;
    let obj;
    switch (kind) {
      case 'rect':
        obj = new Rect({ left: cx - 60, top: cy - 40, width: 120, height: 80, fill: shapeColor, rx: 4, ry: 4 });
        break;
      case 'circle':
        obj = new Circle({ left: cx - 50, top: cy - 50, radius: 50, fill: shapeColor });
        break;
      case 'triangle':
        obj = new Triangle({ left: cx - 55, top: cy - 50, width: 110, height: 100, fill: shapeColor });
        break;
      case 'line':
        obj = new Line([cx - 80, cy, cx + 80, cy], { stroke: shapeColor, strokeWidth: 6, strokeLineCap: 'round' });
        break;
    }
    if (obj) {
      canvas.add(obj);
      canvas.setActiveObject(obj);
      canvas.renderAll();
      refreshActiveObject();
    }
  };

  const placeImageOnCanvas = (dataUrl: string) => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    const imgElement = new Image();
    imgElement.onload = () => {
      const fabricImage = new FabricImage(imgElement, {
        left: 50 + Math.random() * 40,
        top: 50 + Math.random() * 40,
      });

      const maxWidth = canvas.width! * 0.7;
      const maxHeight = canvas.height! * 0.7;
      const scale = Math.min(maxWidth / imgElement.width, maxHeight / imgElement.height, 1);
      fabricImage.scaleX = scale;
      fabricImage.scaleY = scale;
      canvas.add(fabricImage);
      canvas.setActiveObject(fabricImage);
      canvas.renderAll();
      refreshActiveObject();
    };
    imgElement.src = dataUrl;
  };

  const isPdf = (file: File) =>
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

  const processFiles = (files: FileList | File[]) => {
    Array.from(files).forEach((file) => {
      // --- PDF: abrir el importador de páginas ---
      if (isPdf(file)) {
        if (file.size > 30 * 1024 * 1024) {
          alert(`El PDF "${file.name}" excede los 30MB.`);
          return;
        }
        addUploadedFile(file); // se adjunta el PDF original al pedido
        setPdfFile(file); // abre el modal de importación
        return;
      }

      // --- Imágenes ---
      if (!file.type.startsWith('image/')) {
        alert(`El archivo "${file.name}" no es una imagen ni un PDF.`);
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        alert(`El archivo "${file.name}" excede los 10MB.`);
        return;
      }
      addUploadedFile(file);
      const reader = new FileReader();
      reader.onload = (event) => placeImageOnCanvas(event.target?.result as string);
      reader.readAsDataURL(file);
    });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !fabricRef.current) return;
    processFiles(files);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const files = e.dataTransfer.files;
    if (!files || !fabricRef.current) return;
    processFiles(files);
  };

  // ===== Quitar fondo con IA =====
  const handleRemoveBackground = async () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObject();
    if (!active || active.type !== 'image') {
      setBgError('Selecciona primero una imagen en el lienzo.');
      return;
    }

    setBgError(null);
    setRemovingBg(true);
    setBgRemovalProgress(0);

    try {
      const imageObj = active as FabricImage;
      const element = imageObj.getElement() as HTMLImageElement;
      const sourceSrc = element.src;

      const resultDataUrl = await removeImageBackground(sourceSrc, {
        onProgress: (pct) => setBgRemovalProgress(pct),
      });

      const newImg = new Image();
      newImg.onload = () => {
        imageObj.setElement(newImg);
        imageObj.dirty = true;
        canvas.renderAll();
        scheduleExport();
        setRemovingBg(false);
        setBgRemovalProgress(100);
      };
      newImg.src = resultDataUrl;
    } catch (err) {
      console.error('Error al quitar el fondo:', err);
      setBgError('No se pudo quitar el fondo. Inténtalo de nuevo con otra imagen.');
      setRemovingBg(false);
    }
  };

  // ===== Quitar fondo manual (abre el editor) =====
  const openManualBackground = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObject();
    if (!active || active.type !== 'image') {
      setBgError('Selecciona primero una imagen en el lienzo.');
      return;
    }
    setBgError(null);
    const element = (active as FabricImage).getElement() as HTMLImageElement;
    setManualBgSrc(element.src);
  };

  const applyManualBackground = (dataUrl: string) => {
    const canvas = fabricRef.current;
    if (!canvas) {
      setManualBgSrc(null);
      return;
    }
    const active = canvas.getActiveObject();
    if (active && active.type === 'image') {
      const imageObj = active as FabricImage;
      const newImg = new Image();
      newImg.onload = () => {
        imageObj.setElement(newImg);
        imageObj.dirty = true;
        canvas.renderAll();
        scheduleExport();
      };
      newImg.src = dataUrl;
    }
    setManualBgSrc(null);
  };

  // ===== Opacidad / Rotación / Voltear =====
  const applyOpacity = (value: number) => {
    setObjOpacity(value);
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (canvas && active) {
      active.set('opacity', value / 100);
      canvas.renderAll();
      scheduleExport();
    }
  };

  const applyAngle = (value: number) => {
    setObjAngle(value);
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (canvas && active) {
      active.rotate(value);
      canvas.renderAll();
      scheduleExport();
    }
  };

  const flip = (axis: 'x' | 'y') => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (canvas && active) {
      if (axis === 'x') active.set('flipX', !active.flipX);
      else active.set('flipY', !active.flipY);
      canvas.renderAll();
      scheduleExport();
    }
  };

  // ===== Filtros de imagen =====
  const applyImageFilters = (next: ImageFilters) => {
    setImgFilters(next);
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (!canvas || !active || active.type !== 'image') return;
    const img = active as FabricImage;

    const list = [];
    if (next.grayscale) list.push(new fabricFilters.Grayscale());
    if (next.invert) list.push(new fabricFilters.Invert());
    if (next.sepia) list.push(new fabricFilters.Sepia());
    if (next.brightness !== 0) list.push(new fabricFilters.Brightness({ brightness: next.brightness }));
    if (next.contrast !== 0) list.push(new fabricFilters.Contrast({ contrast: next.contrast }));
    if (next.saturation !== 0) list.push(new fabricFilters.Saturation({ saturation: next.saturation }));

    img.filters = list;
    img.applyFilters();
    canvas.renderAll();
    scheduleExport();
  };

  const duplicateSelected = async () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObject();
    if (!active) return;
    const cloned = await active.clone();
    cloned.set({ left: (active.left || 0) + 20, top: (active.top || 0) + 20 });
    canvas.add(cloned);
    canvas.setActiveObject(cloned);
    canvas.renderAll();
  };

  const bringForward = () => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (canvas && active) {
      canvas.bringObjectForward(active);
      canvas.renderAll();
      scheduleExport();
    }
  };

  const sendBackward = () => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (canvas && active) {
      canvas.sendObjectBackwards(active);
      canvas.renderAll();
      scheduleExport();
    }
  };

  const clearCanvas = () => {
    if (!fabricRef.current) return;
    if (!confirm('¿Limpiar todo el lienzo? Esta acción no se puede deshacer.')) return;
    fabricRef.current.clear();
    fabricRef.current.backgroundColor = backgroundColor === 'transparent' ? '' : backgroundColor;
    fabricRef.current.renderAll();
    setActiveObject(null);
    scheduleExport();
  };

  const downloadPng = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL({ format: 'png', quality: 1, multiplier: 2 });
    const link = document.createElement('a');
    link.download = `DEEE-TODO-diseno-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
  };

  const zoomIn = () => {
    if (!fabricRef.current) return;
    const zoom = fabricRef.current.getZoom();
    fabricRef.current.setZoom(Math.min(zoom * 1.2, 3));
  };

  const zoomOut = () => {
    if (!fabricRef.current) return;
    const zoom = fabricRef.current.getZoom();
    fabricRef.current.setZoom(Math.max(zoom / 1.2, 0.5));
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar */}
      <div className="glass rounded-lg p-3 flex items-center gap-2 flex-wrap">
        <button
          onClick={() => setActiveTab('text')}
          className={cn('flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-all', activeTab === 'text' ? 'bg-neon-cyan text-dark' : 'hover:bg-dark-lighter text-gray-400')}
        >
          <Type size={16} /> Texto
        </button>
        <button
          onClick={() => setActiveTab('image')}
          className={cn('flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-all', activeTab === 'image' ? 'bg-neon-cyan text-dark' : 'hover:bg-dark-lighter text-gray-400')}
        >
          <ImagePlus size={16} /> Imagen
        </button>
        <button
          onClick={() => setActiveTab('shapes')}
          className={cn('flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-all', activeTab === 'shapes' ? 'bg-neon-cyan text-dark' : 'hover:bg-dark-lighter text-gray-400')}
        >
          <Shapes size={16} /> Formas
        </button>
        <button
          onClick={() => setActiveTab('background')}
          className={cn('flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-all', activeTab === 'background' ? 'bg-neon-cyan text-dark' : 'hover:bg-dark-lighter text-gray-400')}
        >
          <Palette size={16} /> Fondo
        </button>

        <div className="flex-1" />

        <button onClick={zoomIn} className="p-2 rounded-md hover:bg-dark-lighter text-gray-400 hover:text-neon-cyan transition-all" title="Acercar">
          <ZoomIn size={18} />
        </button>
        <button onClick={zoomOut} className="p-2 rounded-md hover:bg-dark-lighter text-gray-400 hover:text-neon-cyan transition-all" title="Alejar">
          <ZoomOut size={18} />
        </button>
        <button onClick={downloadPng} className="p-2 rounded-md hover:bg-dark-lighter text-gray-400 hover:text-neon-cyan transition-all" title="Descargar PNG">
          <Download size={18} />
        </button>
        <button onClick={deleteSelected} className="p-2 rounded-md hover:bg-dark-lighter text-gray-400 hover:text-red-400 transition-all" title="Eliminar seleccionado (Supr)">
          <Trash2 size={18} />
        </button>
        <button onClick={clearCanvas} className="p-2 rounded-md hover:bg-dark-lighter text-gray-400 hover:text-red-400 transition-all" title="Limpiar lienzo">
          <RotateCcw size={18} />
        </button>
      </div>

      {/* Panel contextual del objeto seleccionado */}
      {hasActiveObject && (
        <div className="glass rounded-lg p-3 space-y-3 animate-pop-in border border-neon-cyan/30">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-medium text-neon-cyan flex items-center gap-1.5">
              <Move size={14} />
              {activeObjectType === 'image' ? 'Imagen seleccionada' : activeObjectType === 'text' ? 'Texto seleccionado' : 'Elemento seleccionado'}
            </span>
            <div className="w-px h-6 bg-dark-accent mx-1" />

            {activeObjectType === 'image' && (
              <>
                <button
                  onClick={handleRemoveBackground}
                  disabled={isRemovingBg}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-neon-purple/20 border border-neon-purple/50 text-neon-purple hover:bg-neon-purple/30 text-xs font-semibold transition-all disabled:opacity-50 disabled:cursor-wait"
                >
                  {isRemovingBg ? <Loader2 size={14} className="animate-spin" /> : <Wand2 size={14} />}
                  {isRemovingBg ? `Quitando fondo... ${bgRemovalProgress}%` : 'Quitar fondo (IA)'}
                </button>
                <button
                  onClick={openManualBackground}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-neon-cyan/10 border border-neon-cyan/40 text-neon-cyan hover:bg-neon-cyan/20 text-xs font-semibold transition-all"
                  title="Borra el fondo a mano o con la varita mágica"
                >
                  <Eraser size={14} /> Quitar fondo (manual)
                </button>
                <button
                  onClick={() => setShowFilters((v) => !v)}
                  className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all border',
                    showFilters ? 'bg-neon-cyan/10 border-neon-cyan/40 text-neon-cyan' : 'border-dark-accent text-gray-400 hover:text-neon-cyan')}
                >
                  <SlidersHorizontal size={14} /> Filtros
                </button>
                <button onClick={() => flip('x')} className="p-1.5 rounded-md hover:bg-dark-lighter text-gray-400 hover:text-neon-cyan transition-all" title="Voltear horizontal">
                  <FlipHorizontal2 size={16} />
                </button>
                <button onClick={() => flip('y')} className="p-1.5 rounded-md hover:bg-dark-lighter text-gray-400 hover:text-neon-cyan transition-all" title="Voltear vertical">
                  <FlipVertical2 size={16} />
                </button>
              </>
            )}

            <button onClick={duplicateSelected} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md hover:bg-dark-lighter text-gray-400 hover:text-neon-cyan text-xs font-medium transition-all" title="Duplicar">
              <CopyIcon size={14} /> Duplicar
            </button>
            <button onClick={bringForward} className="p-1.5 rounded-md hover:bg-dark-lighter text-gray-400 hover:text-neon-cyan transition-all" title="Traer al frente">
              <BringToFront size={16} />
            </button>
            <button onClick={sendBackward} className="p-1.5 rounded-md hover:bg-dark-lighter text-gray-400 hover:text-neon-cyan transition-all" title="Enviar atrás">
              <SendToBack size={16} />
            </button>
          </div>

          {/* Opacidad + Rotación */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <label className="flex items-center gap-2 text-xs text-gray-400">
              <span className="w-16">Opacidad</span>
              <input
                type="range"
                min={10}
                max={100}
                value={objOpacity}
                onChange={(e) => applyOpacity(parseInt(e.target.value))}
                className="flex-1 accent-neon-cyan"
              />
              <span className="w-9 tabular-nums text-right">{objOpacity}%</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-gray-400">
              <span className="w-16">Rotación</span>
              <input
                type="range"
                min={0}
                max={360}
                value={objAngle}
                onChange={(e) => applyAngle(parseInt(e.target.value))}
                className="flex-1 accent-neon-cyan"
              />
              <span className="w-9 tabular-nums text-right">{objAngle}°</span>
            </label>
          </div>

          {/* Filtros de imagen */}
          {activeObjectType === 'image' && showFilters && (
            <div className="space-y-3 pt-2 border-t border-dark-accent/60 animate-pop-in">
              <div className="flex flex-wrap gap-2">
                {([
                  { key: 'grayscale', label: 'B/N' },
                  { key: 'sepia', label: 'Sepia' },
                  { key: 'invert', label: 'Invertir' },
                ] as const).map((f) => (
                  <button
                    key={f.key}
                    onClick={() => applyImageFilters({ ...imgFilters, [f.key]: !imgFilters[f.key] })}
                    className={cn('px-3 py-1.5 rounded-md border text-xs font-medium transition-all',
                      imgFilters[f.key] ? 'bg-neon-cyan/10 border-neon-cyan/40 text-neon-cyan' : 'border-dark-accent text-gray-400 hover:text-foreground')}
                  >
                    {f.label}
                  </button>
                ))}
                <button
                  onClick={() => applyImageFilters(DEFAULT_FILTERS)}
                  className="px-3 py-1.5 rounded-md border border-dark-accent text-gray-400 hover:text-red-400 text-xs font-medium transition-all ml-auto"
                >
                  Restablecer
                </button>
              </div>
              {([
                { key: 'brightness', label: 'Brillo' },
                { key: 'contrast', label: 'Contraste' },
                { key: 'saturation', label: 'Saturación' },
              ] as const).map((f) => (
                <label key={f.key} className="flex items-center gap-2 text-xs text-gray-400">
                  <span className="w-20">{f.label}</span>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    value={Math.round(imgFilters[f.key] * 100)}
                    onChange={(e) => applyImageFilters({ ...imgFilters, [f.key]: parseInt(e.target.value) / 100 })}
                    className="flex-1 accent-neon-cyan"
                  />
                  <span className="w-9 tabular-nums text-right">{Math.round(imgFilters[f.key] * 100)}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Aviso de error de quitar fondo */}
      {bgError && (
        <div className="text-xs text-red-400 px-3 py-2 rounded-md bg-red-500/10 border border-red-500/30">
          {bgError}
        </div>
      )}

      {/* Barra de progreso de quitar fondo */}
      {isRemovingBg && (
        <div className="glass rounded-lg p-3 space-y-2 animate-pop-in">
          <div className="flex items-center justify-between text-xs text-neon-purple">
            <span className="flex items-center gap-1.5">
              <Sparkles size={14} className="animate-pulse" />
              La IA está recortando tu imagen...
            </span>
            <span>{bgRemovalProgress}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-dark-lighter overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-neon-purple to-neon-pink transition-all duration-300"
              style={{ width: `${bgRemovalProgress}%` }}
            />
          </div>
          <p className="text-[11px] text-gray-500">
            La primera vez puede tardar un poco mientras se descarga el modelo. Todo ocurre en tu navegador. 🔒
          </p>
        </div>
      )}

      {/* Tool Panel */}
      <div className="glass rounded-lg p-4">
        {activeTab === 'text' && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={textOptions.text}
                onChange={(e) => setTextOptions((prev) => ({ ...prev, text: e.target.value }))}
                onKeyDown={(e) => e.key === 'Enter' && addText()}
                placeholder="Escribe tu texto aquí..."
                className="flex-1 px-3 py-2 rounded-md bg-dark-lighter border border-dark-accent text-foreground placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-neon-cyan text-sm"
              />
              <button
                onClick={addText}
                disabled={!textOptions.text.trim()}
                className="px-4 py-2 rounded-md bg-neon-cyan text-dark font-medium text-sm hover:bg-neon-cyan/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                Añadir
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={textOptions.font}
                onChange={(e) => setTextOptions((prev) => ({ ...prev, font: e.target.value }))}
                className="px-3 py-2 rounded-md bg-dark-lighter border border-dark-accent text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-neon-cyan"
              >
                {FONTS.map((font) => (
                  <option key={font} value={font} style={{ fontFamily: font }}>{font}</option>
                ))}
              </select>

              <div className="flex items-center gap-1">
                <label className="text-xs text-gray-500 whitespace-nowrap">Tam:</label>
                <input
                  type="number"
                  value={textOptions.size}
                  onChange={(e) => setTextOptions((prev) => ({ ...prev, size: parseInt(e.target.value) || 24 }))}
                  min={8}
                  max={200}
                  className="w-full px-3 py-2 rounded-md bg-dark-lighter border border-dark-accent text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-neon-cyan"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => setTextOptions((prev) => ({ ...prev, bold: !prev.bold }))}
                className={cn('p-2 rounded-md transition-all', textOptions.bold ? 'bg-neon-cyan text-dark' : 'hover:bg-dark-lighter text-gray-400')}
                title="Negrita"
              >
                <Bold size={16} />
              </button>
              <button
                onClick={() => setTextOptions((prev) => ({ ...prev, italic: !prev.italic }))}
                className={cn('p-2 rounded-md transition-all', textOptions.italic ? 'bg-neon-cyan text-dark' : 'hover:bg-dark-lighter text-gray-400')}
                title="Cursiva"
              >
                <Italic size={16} />
              </button>
              <button
                onClick={() => setTextOptions((prev) => ({ ...prev, underline: !prev.underline }))}
                className={cn('p-2 rounded-md transition-all', textOptions.underline ? 'bg-neon-cyan text-dark' : 'hover:bg-dark-lighter text-gray-400')}
                title="Subrayado"
              >
                <Underline size={16} />
              </button>

              <div className="w-px h-6 bg-dark-accent mx-1" />

              <button onClick={() => setTextOptions((prev) => ({ ...prev, align: 'left' }))} className={cn('p-2 rounded-md transition-all', textOptions.align === 'left' ? 'bg-neon-cyan text-dark' : 'hover:bg-dark-lighter text-gray-400')} title="Alinear izquierda">
                <AlignLeft size={16} />
              </button>
              <button onClick={() => setTextOptions((prev) => ({ ...prev, align: 'center' }))} className={cn('p-2 rounded-md transition-all', textOptions.align === 'center' ? 'bg-neon-cyan text-dark' : 'hover:bg-dark-lighter text-gray-400')} title="Centrar">
                <AlignCenter size={16} />
              </button>
              <button onClick={() => setTextOptions((prev) => ({ ...prev, align: 'right' }))} className={cn('p-2 rounded-md transition-all', textOptions.align === 'right' ? 'bg-neon-cyan text-dark' : 'hover:bg-dark-lighter text-gray-400')} title="Alinear derecha">
                <AlignRight size={16} />
              </button>

              <div className="flex-1" />
              <label className="text-xs text-gray-400">Color:</label>
              <input
                type="color"
                value={textOptions.color}
                onChange={(e) => setTextOptions((prev) => ({ ...prev, color: e.target.value }))}
                className="w-8 h-8 rounded cursor-pointer border border-dark-accent"
              />
            </div>
          </div>
        )}

        {activeTab === 'shapes' && (
          <div className="space-y-3">
            <p className="text-sm text-gray-400">Añade formas y líneas para componer tu diseño:</p>
            <div className="grid grid-cols-4 gap-2">
              <button onClick={() => addShape('rect')} className="flex flex-col items-center gap-1 py-3 rounded-md border border-dark-accent hover:border-neon-cyan text-gray-400 hover:text-neon-cyan transition-all">
                <Square size={22} /> <span className="text-xs">Rectángulo</span>
              </button>
              <button onClick={() => addShape('circle')} className="flex flex-col items-center gap-1 py-3 rounded-md border border-dark-accent hover:border-neon-cyan text-gray-400 hover:text-neon-cyan transition-all">
                <CircleIcon size={22} /> <span className="text-xs">Círculo</span>
              </button>
              <button onClick={() => addShape('triangle')} className="flex flex-col items-center gap-1 py-3 rounded-md border border-dark-accent hover:border-neon-cyan text-gray-400 hover:text-neon-cyan transition-all">
                <TriangleIcon size={22} /> <span className="text-xs">Triángulo</span>
              </button>
              <button onClick={() => addShape('line')} className="flex flex-col items-center gap-1 py-3 rounded-md border border-dark-accent hover:border-neon-cyan text-gray-400 hover:text-neon-cyan transition-all">
                <Minus size={22} /> <span className="text-xs">Línea</span>
              </button>
            </div>
            <div className="flex items-center gap-3 pt-1">
              <label className="text-sm text-gray-400">Color de la forma:</label>
              <input
                type="color"
                value={shapeColor}
                onChange={(e) => setShapeColor(e.target.value)}
                className="w-10 h-10 rounded cursor-pointer border border-dark-accent"
              />
              <div className="flex flex-wrap gap-1.5">
                {PRESET_COLORS.slice(0, 8).map((c) => (
                  <button
                    key={c}
                    onClick={() => setShapeColor(c)}
                    className={cn('w-6 h-6 rounded border-2 transition-all hover:scale-110', shapeColor === c ? 'border-neon-cyan' : 'border-dark-accent')}
                    style={{ backgroundColor: c }}
                    title={c}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'image' && (
          <div className="space-y-3">
            <p className="text-sm text-gray-400">
              Sube una imagen, logo o <span className="text-neon-cyan font-medium">documento PDF</span>.
              Podrás moverlo, redimensionarlo, rotarlo, aplicar filtros y{' '}
              <span className="text-neon-purple font-medium">quitarle el fondo (IA o manual)</span>.
            </p>
            <button
              onClick={() => fileInputRef.current?.click()}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              className="w-full py-8 rounded-lg border-2 border-dashed border-dark-accent hover:border-neon-cyan text-gray-400 hover:text-neon-cyan transition-all flex flex-col items-center gap-2 cursor-pointer"
            >
              <ImagePlus size={32} />
              <span className="text-sm font-medium">Haz clic o arrastra una imagen o PDF</span>
              <span className="text-xs text-gray-500">PNG, JPG, SVG (10MB) · PDF (30MB)</span>
            </button>
            <input ref={fileInputRef} type="file" accept="image/*,application/pdf,.pdf" multiple onChange={handleImageUpload} className="hidden" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="flex items-start gap-2 p-3 rounded-md bg-neon-purple/5 border border-neon-purple/20">
                <Wand2 size={16} className="text-neon-purple flex-shrink-0 mt-0.5" />
                <p className="text-xs text-gray-400">
                  <span className="text-neon-purple font-medium">Fondo con IA:</span> recorte automático
                  en un clic. Ideal para logos y fotos de producto.
                </p>
              </div>
              <div className="flex items-start gap-2 p-3 rounded-md bg-neon-cyan/5 border border-neon-cyan/20">
                <Eraser size={16} className="text-neon-cyan flex-shrink-0 mt-0.5" />
                <p className="text-xs text-gray-400">
                  <span className="text-neon-cyan font-medium">Fondo manual:</span> borrador y varita
                  mágica para un control total del recorte.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-gray-500">
              <Move size={14} />
              <span>Arrastra para mover · Esquinas para redimensionar · Borde superior para rotar</span>
            </div>
          </div>
        )}

        {activeTab === 'background' && (
          <div className="space-y-3">
            <p className="text-sm text-gray-400 mb-2">Color de fondo del producto:</p>

            <div className="flex flex-wrap gap-2 mb-2">
              {BG_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  onClick={() => setBackgroundColor(preset.value)}
                  className={cn(
                    'px-3 py-1.5 rounded-md border text-xs font-medium transition-all',
                    backgroundColor === preset.value ? 'border-neon-cyan text-neon-cyan bg-neon-cyan/10' : 'border-dark-accent text-gray-400 hover:text-foreground'
                  )}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-6 gap-2">
              {PRESET_COLORS.map((color) => (
                <button
                  key={color}
                  onClick={() => setBackgroundColor(color)}
                  className={cn(
                    'w-full aspect-square rounded-md border-2 transition-all hover:scale-110',
                    backgroundColor === color ? 'border-neon-cyan ring-2 ring-neon-cyan/50' : 'border-dark-accent'
                  )}
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
            </div>
            <div className="flex items-center gap-3 pt-2">
              <label className="text-sm text-gray-400">Personalizado:</label>
              <input
                type="color"
                value={backgroundColor === 'transparent' ? '#ffffff' : backgroundColor}
                onChange={(e) => setBackgroundColor(e.target.value)}
                className="w-10 h-10 rounded cursor-pointer border border-dark-accent"
              />
              <span className="text-xs text-gray-500 font-mono">{backgroundColor}</span>
            </div>
          </div>
        )}
      </div>

      {/* Canvas Area */}
      <div
        ref={containerRef}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className={cn(
          'relative rounded-lg overflow-hidden border border-dark-accent flex items-center justify-center p-4',
          backgroundColor === 'transparent' ? 'bg-checkerboard' : 'bg-dark-lighter'
        )}
      >
        {!canvasReady && (
          <div className="absolute inset-0 flex items-center justify-center z-10 bg-dark-lighter">
            <div className="text-center space-y-3">
              <div className="w-10 h-10 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-gray-400 text-sm">Iniciando editor...</p>
            </div>
          </div>
        )}
        <div className="shadow-2xl rounded-md overflow-hidden">
          <canvas ref={canvasRef} />
        </div>
      </div>

      {/* Help text */}
      <p className="text-xs text-gray-600 text-center">
        Selecciona un elemento para moverlo, redimensionarlo o rotarlo · Pulsa Supr para eliminar
      </p>

      {/* Modal de quitar fondo manual */}
      {manualBgSrc && (
        <ManualBackgroundRemover
          imageSrc={manualBgSrc}
          onApply={applyManualBackground}
          onClose={() => setManualBgSrc(null)}
        />
      )}

      {/* Modal de importación de PDF */}
      {pdfFile && (
        <PdfImportModal
          file={pdfFile}
          onAddPage={(dataUrl) => placeImageOnCanvas(dataUrl)}
          onClose={() => setPdfFile(null)}
        />
      )}
    </div>
  );
}
