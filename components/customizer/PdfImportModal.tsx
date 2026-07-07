'use client';

import { useEffect, useState, useCallback } from 'react';
import { X, FileText, Check, Loader2, CheckSquare, Square } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { renderPdfToImages, renderPdfPage, type PdfPageImage } from '@/lib/utils/pdf';

interface PdfImportModalProps {
  file: File;
  /** Se llama por cada página añadida (imagen a alta resolución). */
  onAddPage: (dataUrl: string, pageNumber: number) => void;
  onClose: () => void;
}

export default function PdfImportModal({ file, onAddPage, onClose }: PdfImportModalProps) {
  const [pages, setPages] = useState<PdfPageImage[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const imgs = await renderPdfToImages(file, {
          scale: 1.1,
          onProgress: (done, total) => !cancelled && setProgress({ done, total }),
        });
        if (cancelled) return;
        setPages(imgs);
        // Por defecto seleccionamos la primera página.
        setSelected(new Set(imgs.length ? [1] : []));
      } catch (err) {
        console.error('Error al leer el PDF:', err);
        if (!cancelled) setError('No se pudo leer el PDF. Comprueba que el archivo no esté dañado o protegido.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [file]);

  const toggle = (pageNumber: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(pageNumber)) next.delete(pageNumber);
      else next.add(pageNumber);
      return next;
    });
  };

  const allSelected = pages.length > 0 && selected.size === pages.length;
  const toggleAll = () => {
    setSelected(allSelected ? new Set() : new Set(pages.map((p) => p.pageNumber)));
  };

  const handleAdd = useCallback(async () => {
    if (selected.size === 0) return;
    setAdding(true);
    try {
      const numbers = Array.from(selected).sort((a, b) => a - b);
      for (const n of numbers) {
        // Re-renderizamos a alta resolución para máxima calidad de impresión.
        const hi = await renderPdfPage(file, n, 2.5);
        if (hi) onAddPage(hi.dataUrl, n);
      }
      onClose();
    } catch (err) {
      console.error('Error al añadir páginas:', err);
      setError('No se pudieron añadir las páginas seleccionadas.');
    } finally {
      setAdding(false);
    }
  }, [selected, file, onAddPage, onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="glass rounded-2xl w-full max-w-3xl max-h-[92vh] overflow-hidden flex flex-col border border-neon-cyan/20">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="text-neon-cyan flex-shrink-0" size={20} />
            <div className="min-w-0">
              <h3 className="text-lg font-bold text-foreground truncate">Importar PDF</h3>
              <p className="text-xs text-gray-500 truncate">{file.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-md hover:bg-dark-lighter text-gray-400 hover:text-red-400 transition-all flex-shrink-0"
            title="Cerrar (Esc)"
          >
            <X size={20} />
          </button>
        </div>

        {/* Toolbar */}
        {!loading && !error && pages.length > 0 && (
          <div className="px-5 py-3 border-b border-white/10 flex items-center justify-between gap-3">
            <button
              onClick={toggleAll}
              className="flex items-center gap-2 text-sm text-gray-400 hover:text-neon-cyan transition-all"
            >
              {allSelected ? <CheckSquare size={16} /> : <Square size={16} />}
              {allSelected ? 'Quitar selección' : 'Seleccionar todas'}
            </button>
            <span className="text-xs text-gray-500">
              {pages.length} página(s) · {selected.size} seleccionada(s)
            </span>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-5 min-h-[280px]">
          {loading && (
            <div className="h-full flex flex-col items-center justify-center gap-3 text-gray-400 py-12">
              <Loader2 className="animate-spin text-neon-cyan" size={30} />
              <span className="text-sm">
                Leyendo PDF... {progress.total ? `${progress.done}/${progress.total}` : ''}
              </span>
            </div>
          )}

          {error && (
            <div className="h-full flex items-center justify-center py-12">
              <p className="text-sm text-red-400 text-center max-w-sm">{error}</p>
            </div>
          )}

          {!loading && !error && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {pages.map((page) => {
                const isSel = selected.has(page.pageNumber);
                return (
                  <button
                    key={page.pageNumber}
                    onClick={() => toggle(page.pageNumber)}
                    className={cn(
                      'relative group rounded-lg overflow-hidden border-2 transition-all bg-white',
                      isSel ? 'border-neon-cyan ring-2 ring-neon-cyan/40' : 'border-dark-accent hover:border-neon-cyan/50'
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={page.dataUrl} alt={`Página ${page.pageNumber}`} className="w-full h-auto block" />
                    <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] font-medium">
                      Pág. {page.pageNumber}
                    </span>
                    <span
                      className={cn(
                        'absolute top-1.5 right-1.5 w-5 h-5 rounded-md flex items-center justify-center transition-all',
                        isSel ? 'bg-neon-cyan text-dark' : 'bg-black/50 text-transparent group-hover:text-white/60'
                      )}
                    >
                      <Check size={13} />
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-white/10 flex items-center gap-3 justify-between">
          <p className="text-xs text-gray-500 hidden sm:block">
            Las páginas se añaden al lienzo como imágenes editables. El PDF original se adjunta al pedido.
          </p>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={onClose}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-md border border-dark-accent text-gray-400 hover:text-foreground hover:border-gray-500 text-sm font-medium transition-all"
            >
              Cancelar
            </button>
            <button
              onClick={handleAdd}
              disabled={loading || adding || selected.size === 0}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-neon-cyan text-dark hover:bg-neon-cyan/90 text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {adding ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
              {adding ? 'Añadiendo...' : `Añadir ${selected.size || ''} página(s)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
