import { create } from 'zustand';
import type {
  ServiceType,
  CopyFormatValue,
  MaterialValue,
  BindingValue,
  ColorModeValue,
  SidesValue,
  OrientationValue,
  PaperWeightValue,
  FinishValue,
} from '@/lib/data/copisteria';

export interface OrderSettings {
  serviceType: ServiceType;
  size: CopyFormatValue;
  customWidth?: number;
  customHeight?: number;
  material: MaterialValue;
  binding: BindingValue;
  colorMode: ColorModeValue;
  sides: SidesValue;
  orientation: OrientationValue;
  paperWeight: PaperWeightValue;
  finish: FinishValue;
  copies: number;
  notes: string;
}

export interface CustomizerState {
  // Canvas state
  backgroundColor: string;
  canvasDataUrl: string | null;
  uploadedFiles: File[];

  // Selección activa en el canvas
  hasActiveObject: boolean;
  activeObjectType: 'text' | 'image' | 'other' | null;

  // Estado del procesamiento de "quitar fondo" con IA
  isRemovingBg: boolean;
  bgRemovalProgress: number; // 0-100

  // Order settings
  orderSettings: OrderSettings;

  // Submission state
  sendMethod: 'whatsapp' | 'email';
  isSubmitting: boolean;
  submitSuccess: boolean;
  submitError: string | null;

  // Actions
  setBackgroundColor: (color: string) => void;
  setCanvasDataUrl: (url: string | null) => void;
  addUploadedFile: (file: File) => void;
  removeUploadedFile: (index: number) => void;
  setActiveObject: (type: 'text' | 'image' | 'other' | null) => void;
  setRemovingBg: (state: boolean) => void;
  setBgRemovalProgress: (progress: number) => void;
  setOrderSettings: (settings: Partial<OrderSettings>) => void;
  setSendMethod: (method: 'whatsapp' | 'email') => void;
  setSubmitting: (state: boolean) => void;
  setSubmitSuccess: (state: boolean) => void;
  setSubmitError: (error: string | null) => void;
  reset: () => void;
}

const defaultOrderSettings: OrderSettings = {
  serviceType: 'fotocopias',
  size: 'A4',
  material: 'normal',
  binding: 'sin_encuadernacion',
  colorMode: 'color',
  sides: 'una_cara',
  orientation: 'vertical',
  paperWeight: 80,
  finish: 'ninguno',
  copies: 1,
  notes: '',
};

export const useCustomizerStore = create<CustomizerState>((set) => ({
  backgroundColor: '#ffffff',
  canvasDataUrl: null,
  uploadedFiles: [],

  hasActiveObject: false,
  activeObjectType: null,

  isRemovingBg: false,
  bgRemovalProgress: 0,

  orderSettings: defaultOrderSettings,

  sendMethod: 'email',
  isSubmitting: false,
  submitSuccess: false,
  submitError: null,

  setBackgroundColor: (color) => set({ backgroundColor: color }),
  setCanvasDataUrl: (url) => set({ canvasDataUrl: url }),
  addUploadedFile: (file) => set((state) => ({
    uploadedFiles: [...state.uploadedFiles, file]
  })),
  removeUploadedFile: (index) => set((state) => ({
    uploadedFiles: state.uploadedFiles.filter((_, i) => i !== index)
  })),
  setActiveObject: (type) => set({
    hasActiveObject: type !== null,
    activeObjectType: type,
  }),
  setRemovingBg: (state) => set({ isRemovingBg: state }),
  setBgRemovalProgress: (progress) => set({ bgRemovalProgress: progress }),
  setOrderSettings: (settings) => set((state) => ({
    orderSettings: { ...state.orderSettings, ...settings }
  })),
  setSendMethod: (method) => set({ sendMethod: method }),
  setSubmitting: (state) => set({ isSubmitting: state }),
  setSubmitSuccess: (state) => set({ submitSuccess: state }),
  setSubmitError: (error) => set({ submitError: error }),
  reset: () => set({
    backgroundColor: '#ffffff',
    canvasDataUrl: null,
    uploadedFiles: [],
    hasActiveObject: false,
    activeObjectType: null,
    isRemovingBg: false,
    bgRemovalProgress: 0,
    orderSettings: { ...defaultOrderSettings },
    sendMethod: 'email',
    isSubmitting: false,
    submitSuccess: false,
    submitError: null,
  }),
}));
