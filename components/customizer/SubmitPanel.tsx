'use client';

import { useState } from 'react';
import { 
  Send, 
  MessageCircle, 
  Mail, 
  Download, 
  CheckCircle2, 
  AlertCircle,
  Sparkles,
  Loader2,
  CreditCard,
  Lock
} from 'lucide-react';
import { useCustomizerStore } from '@/lib/stores/customizerStore';
import { cn } from '@/lib/utils/cn';
import {
  formatSizeLabel,
  getServiceLabel,
  getMaterialLabel,
  getBindingLabel,
  getColorModeLabel,
  getSidesLabel,
  getOrientationLabel,
  getFinishLabel,
} from '@/lib/data/copisteria';

const WHATSAPP_NUMBER = '34657666741';

// Enlace de pago (Stripe Payment Link / PayPal / producto de Shopify).
// Si está configurado, el pago es OBLIGATORIO para confirmar el pedido.
const PAYMENT_URL = process.env.NEXT_PUBLIC_PAYMENT_URL || '';
const PAYMENT_REQUIRED = Boolean(PAYMENT_URL);

export default function SubmitPanel() {
  const {
    canvasDataUrl,
    uploadedFiles,
    orderSettings,
    sendMethod,
    setSendMethod,
    isSubmitting,
    setSubmitting,
    submitSuccess,
    setSubmitSuccess,
    submitError,
    setSubmitError,
  } = useCustomizerStore();

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [serverDelivered, setServerDelivered] = useState(false);

  const getSizeText = () =>
    formatSizeLabel(orderSettings.size, orderSettings.customWidth, orderSettings.customHeight);

  const buildWhatsAppMessage = (filesAttachedByServer: boolean) => {
    const sizeText = getSizeText();
    return [
      `📋 *NUEVO PEDIDO PERSONALIZADO*`,
      `━━━━━━━━━━━━━━━━━━`,
      `👤 *Cliente:* ${customerName || 'No indicado'}`,
      `📧 *Email:* ${customerEmail || 'No indicado'}`,
      `📱 *Teléfono:* ${customerPhone || 'No indicado'}`,
      `━━━━━━━━━━━━━━━━━━`,
      `🛠️ *Servicio:* ${getServiceLabel(orderSettings.serviceType)}`,
      `📐 *Formato:* ${sizeText}`,
      `🌈 *Color:* ${getColorModeLabel(orderSettings.colorMode)}`,
      `📑 *Caras:* ${getSidesLabel(orderSettings.sides)}`,
      `🔄 *Orientación:* ${getOrientationLabel(orderSettings.orientation)}`,
      `📄 *Material:* ${getMaterialLabel(orderSettings.material)} (${orderSettings.paperWeight}g)`,
      `📖 *Encuadernación:* ${getBindingLabel(orderSettings.binding)}`,
      `✨ *Acabado:* ${getFinishLabel(orderSettings.finish)}`,
      `🔢 *Copias:* ${orderSettings.copies}`,
      orderSettings.notes ? `📝 *Notas:* ${orderSettings.notes}` : '',
      `━━━━━━━━━━━━━━━━━━`,
      filesAttachedByServer
        ? `🎨 *Diseño y archivos enviados directamente a la copistería* ✅`
        : `🎨 *Diseño personalizado*`,
      filesAttachedByServer ? '' : `(Adjunta la imagen descargada junto con este mensaje)`,
    ].filter(Boolean).join('\n');
  };

  const downloadDesign = () => {
    if (!canvasDataUrl) return;
    const link = document.createElement('a');
    link.download = `DEEE-TODO-diseno-${Date.now()}.png`;
    link.href = canvasDataUrl;
    link.click();
  };

  const openWhatsAppChat = (filesAttachedByServer: boolean) => {
    const message = buildWhatsAppMessage(filesAttachedByServer);
    const encodedText = encodeURIComponent(message);
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodedText}`, '_blank');
  };

  /** Si el pago es obligatorio, lleva al cliente a la pasarela de pago. */
  const goToPaymentIfRequired = () => {
    if (PAYMENT_REQUIRED) {
      // Pequeño margen para que se vea la pantalla de confirmación antes de redirigir.
      setTimeout(() => window.location.assign(PAYMENT_URL), 1200);
    }
  };

  /** Construye el FormData del pedido con todos los datos y archivos. */
  const buildOrderFormData = (channel: 'email' | 'whatsapp') => {
    const formData = new FormData();
    formData.append('customerName', customerName || 'Cliente anónimo');
    formData.append('customerEmail', customerEmail);
    formData.append('customerPhone', customerPhone);
    formData.append('channel', channel);
    formData.append('serviceType', getServiceLabel(orderSettings.serviceType));
    formData.append('size', getSizeText());
    formData.append('colorMode', getColorModeLabel(orderSettings.colorMode));
    formData.append('sides', getSidesLabel(orderSettings.sides));
    formData.append('orientation', getOrientationLabel(orderSettings.orientation));
    formData.append('material', getMaterialLabel(orderSettings.material));
    formData.append('paperWeight', `${orderSettings.paperWeight}g`);
    formData.append('binding', getBindingLabel(orderSettings.binding));
    formData.append('finish', getFinishLabel(orderSettings.finish));
    formData.append('copies', orderSettings.copies.toString());
    formData.append('notes', orderSettings.notes || '');
    formData.append('paymentStatus', PAYMENT_REQUIRED ? 'pendiente' : 'no_aplica');
    if (canvasDataUrl) formData.append('designImage', canvasDataUrl);
    uploadedFiles.forEach((file, index) => formData.append(`file_${index}`, file));
    return formData;
  };

  /** Envía el pedido al backend. Devuelve { delivered, ... } o null si falla la red. */
  const submitToBackend = async (channel: 'email' | 'whatsapp') => {
    const response = await fetch('/api/orders/submit', {
      method: 'POST',
      body: buildOrderFormData(channel),
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || 'Error al enviar el pedido');
    }
    return result as { delivered?: boolean; message?: string };
  };

  const handleWhatsAppSubmit = async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      // Intentamos entrega directa por el servidor (email a la copistería / WhatsApp API).
      const result = await submitToBackend('whatsapp');
      const deliveredByServer = Boolean(result?.delivered);
      setServerDelivered(deliveredByServer);

      if (!deliveredByServer) {
        // Respaldo: descargamos el diseño para adjuntarlo manualmente.
        downloadDesign();
      }
      // Abrimos el chat de WhatsApp con el resumen del pedido.
      openWhatsAppChat(deliveredByServer);
      setSubmitSuccess(true);
      goToPaymentIfRequired();
    } catch (error: unknown) {
      // Si el backend falla por completo, usamos el respaldo clásico para no bloquear al cliente.
      console.error('Error enviando por WhatsApp:', error);
      setServerDelivered(false);
      downloadDesign();
      openWhatsAppChat(false);
      setSubmitSuccess(true);
      goToPaymentIfRequired();
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailSubmit = async () => {
    if (!customerEmail) {
      setSubmitError('Por favor, introduce tu email para recibir la confirmación del pedido.');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const result = await submitToBackend('email');
      if (result?.delivered === false) {
        setSubmitError(
          'El envío por email no está configurado en el servidor. Prueba con WhatsApp o contáctanos directamente.'
        );
        return;
      }
      setServerDelivered(true);
      setSubmitSuccess(true);
      goToPaymentIfRequired();
    } catch (error: unknown) {
      console.error('Error sending order:', error);
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      setSubmitError(
        `${errorMessage}. Puedes intentar con WhatsApp o contactarnos directamente.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = () => {
    if (sendMethod === 'whatsapp') {
      handleWhatsAppSubmit();
    } else {
      handleEmailSubmit();
    }
  };

  if (submitSuccess) {
    return (
      <div className="glass rounded-lg p-6 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-neon-green/20 flex items-center justify-center mx-auto">
          <CheckCircle2 className="text-neon-green" size={32} />
        </div>
        <h3 className="text-xl font-bold text-foreground">
          {PAYMENT_REQUIRED ? '¡Casi listo! Falta el pago' : '¡Pedido enviado!'}
        </h3>

        {PAYMENT_REQUIRED ? (
          <>
            <p className="text-gray-400 text-sm">
              Hemos recibido tu diseño. Para <strong className="text-foreground">confirmar el pedido
              y que empecemos a producirlo</strong>, completa el pago. Tu pedido queda en espera hasta
              recibir el pago.
            </p>
            <a
              href={PAYMENT_URL}
              className="w-full flex items-center justify-center gap-2 px-6 py-4 rounded-lg font-bold text-base bg-neon-pink text-white hover:bg-neon-pink/90 shadow-lg shadow-neon-pink/50 transition-all animate-pulse-slow"
            >
              <CreditCard size={20} /> Pagar ahora y confirmar
            </a>
            <p className="text-xs text-gray-500">
              Si no se abre la pasarela automáticamente, pulsa el botón. Pago seguro.
            </p>
          </>
        ) : (
          <p className="text-gray-400 text-sm">
            {sendMethod === 'whatsapp'
              ? serverDelivered
                ? 'Tu diseño y archivos se han enviado directamente a la copistería. Se ha abierto WhatsApp para que puedas escribirnos; no necesitas adjuntar nada.'
                : 'Se ha abierto WhatsApp con tu pedido. Adjunta la imagen descargada al mensaje.'
              : 'Hemos recibido tu pedido, diseño y archivos. Te contactaremos pronto con el presupuesto.'}
          </p>
        )}

        <button
          onClick={() => {
            setSubmitSuccess(false);
            setSubmitError(null);
          }}
          className="px-6 py-2 rounded-md border border-neon-cyan text-neon-cyan hover:bg-neon-cyan hover:text-dark font-medium text-sm transition-all"
        >
          Crear otro diseño
        </button>
      </div>
    );
  }

  return (
    <div className="glass rounded-lg p-6 space-y-5">
      <div className="flex items-center gap-2">
        <Sparkles className="text-neon-pink" size={20} />
        <h3 className="text-lg font-bold text-foreground">Finalizar Pedido</h3>
      </div>

      {/* Customer Info */}
      <div className="space-y-3">
        <input
          type="text"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          placeholder="Tu nombre"
          className="w-full px-3 py-2.5 rounded-md bg-dark-lighter border border-dark-accent text-foreground placeholder-gray-500 text-sm focus:outline-none focus:ring-2 focus:ring-neon-cyan"
        />
        <input
          type="email"
          value={customerEmail}
          onChange={(e) => setCustomerEmail(e.target.value)}
          placeholder={sendMethod === 'email' ? 'Tu email *' : 'Tu email (opcional)'}
          className="w-full px-3 py-2.5 rounded-md bg-dark-lighter border border-dark-accent text-foreground placeholder-gray-500 text-sm focus:outline-none focus:ring-2 focus:ring-neon-cyan"
        />
        <input
          type="tel"
          value={customerPhone}
          onChange={(e) => setCustomerPhone(e.target.value)}
          placeholder="Tu teléfono"
          className="w-full px-3 py-2.5 rounded-md bg-dark-lighter border border-dark-accent text-foreground placeholder-gray-500 text-sm focus:outline-none focus:ring-2 focus:ring-neon-cyan"
        />
      </div>

      {/* Send Method Toggle */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Método de envío:</label>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setSendMethod('email')}
            className={cn(
              'flex items-center justify-center gap-2 px-4 py-3 rounded-md border text-sm font-medium transition-all',
              sendMethod === 'email'
                ? 'border-neon-cyan bg-neon-cyan/10 text-neon-cyan'
                : 'border-dark-accent hover:border-neon-cyan/50 text-gray-400'
            )}
          >
            <Mail size={18} />
            Email
          </button>
          <button
            onClick={() => setSendMethod('whatsapp')}
            className={cn(
              'flex items-center justify-center gap-2 px-4 py-3 rounded-md border text-sm font-medium transition-all',
              sendMethod === 'whatsapp'
                ? 'border-neon-green bg-neon-green/10 text-neon-green'
                : 'border-dark-accent hover:border-neon-green/50 text-gray-400'
            )}
          >
            <MessageCircle size={18} />
            WhatsApp
          </button>
        </div>
        {sendMethod === 'whatsapp' && (
          <p className="text-xs text-gray-500 mt-1">
            ✅ Enviamos tu diseño y archivos directamente a la copistería y abrimos el chat de
            WhatsApp. Si no está configurado el envío automático, se descargará la imagen para que
            la adjuntes.
          </p>
        )}
        {sendMethod === 'email' && (
          <p className="text-xs text-gray-500 mt-1">
            ✅ Recomendado. Tu diseño y archivos se envían automáticamente adjuntos, sin que
            tengas que descargar nada.
          </p>
        )}
      </div>

      {/* Download Design Button */}
      <button
        onClick={downloadDesign}
        disabled={!canvasDataUrl}
        className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-md border border-dark-accent hover:border-neon-cyan text-gray-400 hover:text-neon-cyan text-sm font-medium transition-all disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <Download size={16} />
        Descargar diseño (PNG)
      </button>

      {/* Resumen del pedido */}
      <div className="rounded-md bg-dark-lighter/60 border border-dark-accent p-3 space-y-1.5">
        <p className="text-xs font-semibold text-neon-cyan mb-1">Resumen del pedido</p>
        {[
          ['Servicio', getServiceLabel(orderSettings.serviceType)],
          ['Formato', getSizeText()],
          ['Color', getColorModeLabel(orderSettings.colorMode)],
          ['Caras', getSidesLabel(orderSettings.sides)],
          ['Orientación', getOrientationLabel(orderSettings.orientation)],
          ['Material', `${getMaterialLabel(orderSettings.material)} · ${orderSettings.paperWeight}g`],
          ['Encuadernación', getBindingLabel(orderSettings.binding)],
          ['Acabado', getFinishLabel(orderSettings.finish)],
          ['Copias', String(orderSettings.copies)],
        ].map(([label, value]) => (
          <div key={label} className="flex items-center justify-between text-xs">
            <span className="text-gray-500">{label}</span>
            <span className="text-gray-300 font-medium text-right">{value}</span>
          </div>
        ))}
      </div>

      {/* File count indicator */}
      {uploadedFiles.length > 0 && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-neon-cyan/5 border border-neon-cyan/20">
          <span className="text-xs text-neon-cyan font-medium">
            📎 {uploadedFiles.length} archivo(s) adjunto(s) al pedido
          </span>
        </div>
      )}

      {/* Aviso de pago obligatorio */}
      {PAYMENT_REQUIRED && (
        <div className="flex items-start gap-2 p-3 rounded-md bg-neon-pink/10 border border-neon-pink/30">
          <Lock className="text-neon-pink mt-0.5 flex-shrink-0" size={16} />
          <p className="text-xs text-gray-300">
            Para confirmar el pedido se requiere el <strong className="text-neon-pink">pago</strong>.
            Al enviar, te llevaremos a la pasarela de pago segura. Sin pago, el pedido no se produce.
          </p>
        </div>
      )}

      {/* Error Message */}
      {submitError && (
        <div className="flex items-start gap-2 p-3 rounded-md bg-red-500/10 border border-red-500/30">
          <AlertCircle className="text-red-400 mt-0.5 flex-shrink-0" size={16} />
          <p className="text-sm text-red-400">{submitError}</p>
        </div>
      )}

      {/* Submit CTA */}
      <button
        onClick={handleSubmit}
        disabled={isSubmitting || !canvasDataUrl}
        className={cn(
          'w-full flex items-center justify-center gap-2 px-6 py-4 rounded-lg font-bold text-base transition-all',
          'bg-neon-pink hover:bg-neon-pink/90 text-white',
          'shadow-lg shadow-neon-pink/50 hover:shadow-neon-pink/70',
          'disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none',
          isSubmitting && 'opacity-70 cursor-wait'
        )}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="animate-spin" size={20} />
            Enviando pedido...
          </>
        ) : PAYMENT_REQUIRED ? (
          <>
            <CreditCard size={20} />
            Pagar y enviar pedido
          </>
        ) : (
          <>
            <Send size={20} />
            Finalizar y Enviar Diseño
          </>
        )}
      </button>

      {!canvasDataUrl && (
        <p className="text-xs text-gray-500 text-center">
          Añade o sube algo al lienzo para poder enviar tu pedido.
        </p>
      )}
    </div>
  );
}
