'use client';

import {
  Ruler,
  FileText,
  BookOpen,
  Copy,
  StickyNote,
  Package,
  Palette,
  Layers,
  RotateCw,
  Weight,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { useCustomizerStore } from '@/lib/stores/customizerStore';
import { cn } from '@/lib/utils/cn';
import {
  SERVICE_TYPES,
  COPY_FORMATS,
  MATERIALS,
  BINDINGS,
  COLOR_MODES,
  SIDES,
  ORIENTATIONS,
  PAPER_WEIGHTS,
  FINISHES,
} from '@/lib/data/copisteria';

export default function OrderSettingsPanel() {
  const { orderSettings, setOrderSettings } = useCustomizerStore();

  return (
    <div className="glass rounded-lg p-6 space-y-6 h-fit lg:sticky lg:top-28 max-h-[calc(100vh-8rem)] overflow-y-auto custom-scrollbar">
      <div className="flex items-center gap-2 mb-2">
        <Package className="text-neon-pink" size={22} />
        <h2 className="text-lg font-bold text-foreground">Ajustes del Pedido</h2>
      </div>

      {/* Tipo de servicio */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm font-medium text-foreground">
          <Wrench size={16} className="text-neon-cyan" />
          Tipo de servicio
        </label>
        <div className="grid grid-cols-2 gap-2">
          {SERVICE_TYPES.map((service) => (
            <button
              key={service.value}
              onClick={() => setOrderSettings({ serviceType: service.value })}
              title={service.description}
              className={cn(
                'flex items-center gap-2 px-3 py-2.5 rounded-md border text-xs transition-all text-left',
                orderSettings.serviceType === service.value
                  ? 'border-neon-cyan bg-neon-cyan/10 text-neon-cyan'
                  : 'border-dark-accent hover:border-neon-cyan/50 text-gray-400 hover:text-foreground'
              )}
            >
              <span className="text-base">{service.icon}</span>
              <span className="font-medium leading-tight">{service.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tamaño / formato de copia */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm font-medium text-foreground">
          <Ruler size={16} className="text-neon-cyan" />
          Formato / Tamaño de copia
        </label>
        <div className="grid grid-cols-3 gap-2">
          {COPY_FORMATS.map((format) => (
            <button
              key={format.value}
              onClick={() => setOrderSettings({ size: format.value })}
              title={format.hint}
              className={cn(
                'flex flex-col items-center gap-0.5 px-2 py-2 rounded-md border text-xs transition-all',
                orderSettings.size === format.value
                  ? 'border-neon-cyan bg-neon-cyan/10 text-neon-cyan'
                  : 'border-dark-accent hover:border-neon-cyan/50 text-gray-400 hover:text-foreground'
              )}
            >
              <span className="text-base">{format.icon}</span>
              <span className="font-bold">{format.label}</span>
              {format.value !== 'custom' && (
                <span className="text-[9px] opacity-70">{format.mm[0]}×{format.mm[1]}</span>
              )}
            </button>
          ))}
        </div>

        {/* Custom size inputs */}
        {orderSettings.size === 'custom' && (
          <div className="grid grid-cols-2 gap-2 mt-2">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Ancho (mm)</label>
              <input
                type="number"
                value={orderSettings.customWidth || ''}
                onChange={(e) => setOrderSettings({ customWidth: parseInt(e.target.value) || undefined })}
                placeholder="Ancho"
                min={10}
                max={2000}
                className="w-full px-3 py-2 rounded-md bg-dark-lighter border border-dark-accent text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-neon-cyan"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Alto (mm)</label>
              <input
                type="number"
                value={orderSettings.customHeight || ''}
                onChange={(e) => setOrderSettings({ customHeight: parseInt(e.target.value) || undefined })}
                placeholder="Alto"
                min={10}
                max={2000}
                className="w-full px-3 py-2 rounded-md bg-dark-lighter border border-dark-accent text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-neon-cyan"
              />
            </div>
          </div>
        )}
      </div>

      {/* Color */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm font-medium text-foreground">
          <Palette size={16} className="text-neon-cyan" />
          Color
        </label>
        <div className="grid grid-cols-2 gap-2">
          {COLOR_MODES.map((mode) => (
            <button
              key={mode.value}
              onClick={() => setOrderSettings({ colorMode: mode.value })}
              className={cn(
                'flex items-center justify-center gap-2 px-3 py-2.5 rounded-md border text-sm transition-all',
                orderSettings.colorMode === mode.value
                  ? 'border-neon-cyan bg-neon-cyan/10 text-neon-cyan'
                  : 'border-dark-accent hover:border-neon-cyan/50 text-gray-400 hover:text-foreground'
              )}
            >
              <span>{mode.icon}</span>
              <span className="font-medium">{mode.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Caras */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm font-medium text-foreground">
          <Layers size={16} className="text-neon-cyan" />
          Caras de impresión
        </label>
        <div className="grid grid-cols-2 gap-2">
          {SIDES.map((side) => (
            <button
              key={side.value}
              onClick={() => setOrderSettings({ sides: side.value })}
              className={cn(
                'flex items-center justify-center gap-2 px-3 py-2.5 rounded-md border text-sm transition-all',
                orderSettings.sides === side.value
                  ? 'border-neon-cyan bg-neon-cyan/10 text-neon-cyan'
                  : 'border-dark-accent hover:border-neon-cyan/50 text-gray-400 hover:text-foreground'
              )}
            >
              <span>{side.icon}</span>
              <span className="font-medium">{side.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Orientación */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm font-medium text-foreground">
          <RotateCw size={16} className="text-neon-cyan" />
          Orientación
        </label>
        <div className="grid grid-cols-2 gap-2">
          {ORIENTATIONS.map((orientation) => (
            <button
              key={orientation.value}
              onClick={() => setOrderSettings({ orientation: orientation.value })}
              className={cn(
                'flex items-center justify-center gap-2 px-3 py-2.5 rounded-md border text-sm transition-all',
                orderSettings.orientation === orientation.value
                  ? 'border-neon-cyan bg-neon-cyan/10 text-neon-cyan'
                  : 'border-dark-accent hover:border-neon-cyan/50 text-gray-400 hover:text-foreground'
              )}
            >
              <span>{orientation.icon}</span>
              <span className="font-medium">{orientation.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Material Selection */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm font-medium text-foreground">
          <FileText size={16} className="text-neon-cyan" />
          Material / Papel
        </label>
        <div className="space-y-1.5">
          {MATERIALS.map((material) => (
            <button
              key={material.value}
              onClick={() => setOrderSettings({ material: material.value })}
              className={cn(
                'w-full flex items-center justify-between px-3 py-2.5 rounded-md border text-sm transition-all',
                orderSettings.material === material.value
                  ? 'border-neon-cyan bg-neon-cyan/10 text-neon-cyan'
                  : 'border-dark-accent hover:border-neon-cyan/50 text-gray-400 hover:text-foreground'
              )}
            >
              <span className="font-medium">{material.label}</span>
              <span className="text-xs opacity-70">{material.description}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Gramaje */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm font-medium text-foreground">
          <Weight size={16} className="text-neon-cyan" />
          Gramaje (g/m²)
        </label>
        <div className="flex flex-wrap gap-2">
          {PAPER_WEIGHTS.map((weight) => (
            <button
              key={weight}
              onClick={() => setOrderSettings({ paperWeight: weight })}
              className={cn(
                'px-3 py-1.5 rounded-md border text-xs font-medium transition-all',
                orderSettings.paperWeight === weight
                  ? 'border-neon-cyan bg-neon-cyan/10 text-neon-cyan'
                  : 'border-dark-accent hover:border-neon-cyan/50 text-gray-400 hover:text-foreground'
              )}
            >
              {weight}g
            </button>
          ))}
        </div>
      </div>

      {/* Binding Selection */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm font-medium text-foreground">
          <BookOpen size={16} className="text-neon-cyan" />
          Encuadernación
        </label>
        <div className="grid grid-cols-2 gap-2">
          {BINDINGS.map((binding) => (
            <button
              key={binding.value}
              onClick={() => setOrderSettings({ binding: binding.value })}
              className={cn(
                'flex items-center gap-2 px-3 py-2.5 rounded-md border text-sm transition-all',
                orderSettings.binding === binding.value
                  ? 'border-neon-cyan bg-neon-cyan/10 text-neon-cyan'
                  : 'border-dark-accent hover:border-neon-cyan/50 text-gray-400 hover:text-foreground'
              )}
            >
              <span>{binding.icon}</span>
              <span className="font-medium">{binding.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Acabado */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm font-medium text-foreground">
          <Sparkles size={16} className="text-neon-cyan" />
          Acabado
        </label>
        <div className="grid grid-cols-2 gap-2">
          {FINISHES.map((finish) => (
            <button
              key={finish.value}
              onClick={() => setOrderSettings({ finish: finish.value })}
              className={cn(
                'flex items-center gap-2 px-3 py-2.5 rounded-md border text-xs transition-all',
                orderSettings.finish === finish.value
                  ? 'border-neon-cyan bg-neon-cyan/10 text-neon-cyan'
                  : 'border-dark-accent hover:border-neon-cyan/50 text-gray-400 hover:text-foreground'
              )}
            >
              <span>{finish.icon}</span>
              <span className="font-medium leading-tight">{finish.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Quantity */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm font-medium text-foreground">
          <Copy size={16} className="text-neon-cyan" />
          Cantidad de copias
        </label>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setOrderSettings({ copies: Math.max(1, orderSettings.copies - 1) })}
            className="w-10 h-10 rounded-md border border-dark-accent hover:border-neon-cyan text-foreground hover:text-neon-cyan flex items-center justify-center text-lg font-bold transition-all"
          >
            −
          </button>
          <input
            type="number"
            value={orderSettings.copies}
            onChange={(e) => setOrderSettings({ copies: Math.max(1, parseInt(e.target.value) || 1) })}
            min={1}
            max={9999}
            className="w-20 text-center px-3 py-2 rounded-md bg-dark-lighter border border-dark-accent text-foreground text-lg font-bold focus:outline-none focus:ring-2 focus:ring-neon-cyan"
          />
          <button
            onClick={() => setOrderSettings({ copies: Math.min(9999, orderSettings.copies + 1) })}
            className="w-10 h-10 rounded-md border border-dark-accent hover:border-neon-cyan text-foreground hover:text-neon-cyan flex items-center justify-center text-lg font-bold transition-all"
          >
            +
          </button>
          <div className="flex gap-1.5 ml-1">
            {[10, 50, 100].map((preset) => (
              <button
                key={preset}
                onClick={() => setOrderSettings({ copies: preset })}
                className="px-2.5 py-1 rounded-md border border-dark-accent hover:border-neon-cyan text-xs text-gray-400 hover:text-neon-cyan transition-all"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Notes */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm font-medium text-foreground">
          <StickyNote size={16} className="text-neon-cyan" />
          Notas adicionales
        </label>
        <textarea
          value={orderSettings.notes}
          onChange={(e) => setOrderSettings({ notes: e.target.value })}
          placeholder="Instrucciones especiales, acabados, urgencia..."
          rows={3}
          className="w-full px-3 py-2 rounded-md bg-dark-lighter border border-dark-accent text-foreground placeholder-gray-500 text-sm focus:outline-none focus:ring-2 focus:ring-neon-cyan resize-none"
        />
      </div>
    </div>
  );
}
