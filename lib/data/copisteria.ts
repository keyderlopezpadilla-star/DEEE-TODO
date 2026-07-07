/**
 * Constantes compartidas de copistería y diseño para DEEE TODO.
 *
 * Centraliza todas las categorías de copias (formatos ISO 216 A0–A10),
 * materiales, encuadernación, color, caras, orientación, gramaje, acabados
 * y tipos de servicio, para que el editor (OrderSettingsPanel) y el envío
 * (SubmitPanel + API) usen siempre las mismas etiquetas y valores.
 */

// ============================================================
// Tipos de servicio de copistería / diseño
// ============================================================
export const SERVICE_TYPES = [
  { value: 'fotocopias', label: 'Fotocopias', icon: '📄', description: 'Copias en B/N o color' },
  { value: 'impresion', label: 'Impresión documentos', icon: '🖨️', description: 'Archivos, apuntes, PDF' },
  { value: 'gran_formato', label: 'Gran formato', icon: '🖼️', description: 'Planos, pósters, carteles' },
  { value: 'dtf_textil', label: 'DTF / Textil', icon: '👕', description: 'Transfer para ropa' },
  { value: 'vinilo', label: 'Vinilo / Pegatinas', icon: '🏷️', description: 'Adhesivos y rótulos' },
  { value: 'sublimacion', label: 'Sublimación', icon: '☕', description: 'Tazas, regalos, textil' },
  { value: 'uv', label: 'Impresión UV', icon: '💎', description: 'Rígidos y objetos' },
  { value: 'encuadernacion', label: 'Encuadernación', icon: '📚', description: 'Proyectos y trabajos' },
  { value: 'plastificado', label: 'Plastificado', icon: '🛡️', description: 'Protección de documentos' },
  { value: 'diseno', label: 'Diseño personalizado', icon: '🎨', description: 'Creamos tu diseño' },
] as const;

export type ServiceType = (typeof SERVICE_TYPES)[number]['value'];

// ============================================================
// Formatos / categorías de copias (ISO 216 serie A completa)
// ============================================================
export interface CopyFormat {
  value: string;
  label: string;
  /** Dimensiones en milímetros [ancho, alto] en vertical */
  mm: [number, number];
  icon: string;
  /** Nota de uso típico */
  hint?: string;
}

export const COPY_FORMATS: CopyFormat[] = [
  { value: 'A0', label: 'A0', mm: [841, 1189], icon: '🗺️', hint: 'Póster / plano gran formato' },
  { value: 'A1', label: 'A1', mm: [594, 841], icon: '📊', hint: 'Cartel grande' },
  { value: 'A2', label: 'A2', mm: [420, 594], icon: '🖼️', hint: 'Póster' },
  { value: 'A3', label: 'A3', mm: [297, 420], icon: '📐', hint: 'Planos, carteles' },
  { value: 'A4', label: 'A4', mm: [210, 297], icon: '📄', hint: 'Folio estándar' },
  { value: 'A5', label: 'A5', mm: [148, 210], icon: '📋', hint: 'Flyer / cuaderno' },
  { value: 'A6', label: 'A6', mm: [105, 148], icon: '📇', hint: 'Postal' },
  { value: 'A7', label: 'A7', mm: [74, 105], icon: '🎫', hint: 'Ticket / etiqueta' },
  { value: 'A8', label: 'A8', mm: [52, 74], icon: '🏷️', hint: 'Tarjeta pequeña' },
  { value: 'A9', label: 'A9', mm: [37, 52], icon: '🔖', hint: 'Mini etiqueta' },
  { value: 'A10', label: 'A10', mm: [26, 37], icon: '🧷', hint: 'Sello / micro etiqueta' },
  { value: 'custom', label: 'Personalizado', mm: [0, 0], icon: '✏️', hint: 'Medidas a tu gusto' },
];

export type CopyFormatValue = (typeof COPY_FORMATS)[number]['value'];

/** Devuelve la etiqueta legible de un formato (con medidas) */
export function formatSizeLabel(value: string, customW?: number, customH?: number): string {
  if (value === 'custom') {
    return `Personalizado (${customW || '?'}×${customH || '?'} mm)`;
  }
  const f = COPY_FORMATS.find((x) => x.value === value);
  if (!f) return value;
  return `${f.label} (${f.mm[0]}×${f.mm[1]} mm)`;
}

// ============================================================
// Materiales / papel
// ============================================================
export const MATERIALS = [
  { value: 'normal', label: 'Papel normal', description: '80g estándar' },
  { value: 'estucado', label: 'Estucado', description: 'Brillo profesional' },
  { value: 'reciclado', label: 'Reciclado', description: 'Eco-friendly' },
  { value: 'fotografico', label: 'Fotográfico', description: 'Máxima calidad' },
  { value: 'cartulina', label: 'Cartulina', description: 'Rígida y resistente' },
  { value: 'adhesivo', label: 'Adhesivo', description: 'Papel pegatina' },
  { value: 'dtf', label: 'DTF', description: 'Transfer textil' },
  { value: 'vinilo', label: 'Vinilo', description: 'Adhesivo duradero' },
  { value: 'lona', label: 'Lona', description: 'Exterior / banner' },
] as const;

export type MaterialValue = (typeof MATERIALS)[number]['value'];

// ============================================================
// Encuadernación
// ============================================================
export const BINDINGS = [
  { value: 'sin_encuadernacion', label: 'Sin encuadernación', icon: '📃' },
  { value: 'espiral', label: 'Espiral', icon: '🔗' },
  { value: 'encolado', label: 'Encolado', icon: '📖' },
  { value: 'grapado', label: 'Grapado', icon: '📌' },
  { value: 'wire_o', label: 'Wire-O', icon: '🌀' },
  { value: 'tapa_dura', label: 'Tapa dura', icon: '📕' },
] as const;

export type BindingValue = (typeof BINDINGS)[number]['value'];

// ============================================================
// Color
// ============================================================
export const COLOR_MODES = [
  { value: 'color', label: 'Color', icon: '🌈' },
  { value: 'bn', label: 'Blanco y negro', icon: '⚫' },
] as const;

export type ColorModeValue = (typeof COLOR_MODES)[number]['value'];

// ============================================================
// Caras de impresión
// ============================================================
export const SIDES = [
  { value: 'una_cara', label: 'Una cara', icon: '📄' },
  { value: 'doble_cara', label: 'Doble cara', icon: '📑' },
] as const;

export type SidesValue = (typeof SIDES)[number]['value'];

// ============================================================
// Orientación
// ============================================================
export const ORIENTATIONS = [
  { value: 'vertical', label: 'Vertical', icon: '📃' },
  { value: 'horizontal', label: 'Horizontal', icon: '🖼️' },
] as const;

export type OrientationValue = (typeof ORIENTATIONS)[number]['value'];

// ============================================================
// Gramaje (g/m²)
// ============================================================
export const PAPER_WEIGHTS = [80, 90, 100, 120, 160, 200, 250, 300, 350] as const;
export type PaperWeightValue = (typeof PAPER_WEIGHTS)[number];

// ============================================================
// Acabados
// ============================================================
export const FINISHES = [
  { value: 'ninguno', label: 'Sin acabado', icon: '⬜' },
  { value: 'plastificado', label: 'Plastificado', icon: '🛡️' },
  { value: 'laminado_brillo', label: 'Laminado brillo', icon: '✨' },
  { value: 'laminado_mate', label: 'Laminado mate', icon: '🌫️' },
  { value: 'troquelado', label: 'Troquelado', icon: '✂️' },
  { value: 'esquinas_redondeadas', label: 'Esquinas redondeadas', icon: '⬭' },
] as const;

export type FinishValue = (typeof FINISHES)[number]['value'];

// ============================================================
// Helpers de etiqueta (para el resumen / email / WhatsApp)
// ============================================================
function labelFrom<T extends { value: string; label: string }>(list: readonly T[], value: string): string {
  return list.find((x) => x.value === value)?.label ?? value;
}

export const getServiceLabel = (v: string) => labelFrom(SERVICE_TYPES, v);
export const getMaterialLabel = (v: string) => labelFrom(MATERIALS, v);
export const getBindingLabel = (v: string) => labelFrom(BINDINGS, v);
export const getColorModeLabel = (v: string) => labelFrom(COLOR_MODES, v);
export const getSidesLabel = (v: string) => labelFrom(SIDES, v);
export const getOrientationLabel = (v: string) => labelFrom(ORIENTATIONS, v);
export const getFinishLabel = (v: string) => labelFrom(FINISHES, v);
