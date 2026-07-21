'use client';

import { useState } from 'react';
import { Send, CheckCircle2, AlertCircle, Loader2, FileText } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { SERVICE_TYPES } from '@/lib/data/copisteria';

interface FormState {
  name: string;
  email: string;
  phone: string;
  serviceType: string;
  quantity: number;
  description: string;
}

const initialState: FormState = {
  name: '',
  email: '',
  phone: '',
  serviceType: '',
  quantity: 1,
  description: '',
};

export default function QuoteForm() {
  const [form, setForm] = useState<FormState>(initialState);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = (field: keyof FormState, value: string | number) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validación básica en el cliente
    if (form.name.trim().length < 2) return setError('Introduce tu nombre.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return setError('Introduce un email válido.');
    if (form.phone.trim().length < 9) return setError('Introduce un teléfono válido.');
    if (!form.serviceType) return setError('Selecciona un tipo de servicio.');
    if (form.description.trim().length < 10)
      return setError('Cuéntanos un poco más sobre tu proyecto (mín. 10 caracteres).');

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          serviceType: form.serviceType,
          quantity: Number(form.quantity) || 1,
          description: form.description.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo enviar la solicitud.');
      }
      setSuccess(true);
      setForm(initialState);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al enviar. Inténtalo de nuevo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="glass rounded-2xl p-8 text-center space-y-4 max-w-xl mx-auto">
        <div className="w-16 h-16 rounded-full bg-neon-green/20 flex items-center justify-center mx-auto">
          <CheckCircle2 className="text-neon-green" size={32} />
        </div>
        <h3 className="text-2xl font-bold">¡Solicitud enviada!</h3>
        <p className="text-gray-400">
          Hemos recibido tu solicitud de presupuesto. Te contactaremos en las próximas 24 horas
          (días laborables).
        </p>
        <button
          onClick={() => setSuccess(false)}
          className="px-6 py-2.5 rounded-md border border-neon-cyan text-neon-cyan hover:bg-neon-cyan hover:text-dark font-medium text-sm transition-all"
        >
          Pedir otro presupuesto
        </button>
      </div>
    );
  }

  const inputClass =
    'w-full px-4 py-3 rounded-lg bg-dark-lighter border border-dark-accent text-foreground placeholder-gray-500 text-sm focus:outline-none focus:ring-2 focus:ring-neon-cyan focus:border-transparent';

  return (
    <form onSubmit={handleSubmit} className="glass rounded-2xl p-6 md:p-8 space-y-5 max-w-2xl mx-auto">
      <div className="flex items-center gap-2 mb-2">
        <FileText className="text-neon-pink" size={22} />
        <h2 className="text-xl font-bold">Solicita tu presupuesto gratis</h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-gray-400 mb-1.5">Nombre *</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => update('name', e.target.value)}
            placeholder="Tu nombre"
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-sm text-gray-400 mb-1.5">Teléfono *</label>
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => update('phone', e.target.value)}
            placeholder="600 000 000"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className="block text-sm text-gray-400 mb-1.5">Email *</label>
        <input
          type="email"
          value={form.email}
          onChange={(e) => update('email', e.target.value)}
          placeholder="tucorreo@email.com"
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="sm:col-span-2">
          <label className="block text-sm text-gray-400 mb-1.5">Tipo de servicio *</label>
          <select
            value={form.serviceType}
            onChange={(e) => update('serviceType', e.target.value)}
            className={inputClass}
          >
            <option value="">Selecciona...</option>
            {SERVICE_TYPES.map((s) => (
              <option key={s.value} value={s.label}>
                {s.label}
              </option>
            ))}
            <option value="Otro">Otro</option>
          </select>
        </div>
        <div>
          <label className="block text-sm text-gray-400 mb-1.5">Cantidad *</label>
          <input
            type="number"
            min={1}
            value={form.quantity}
            onChange={(e) => update('quantity', parseInt(e.target.value) || 1)}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className="block text-sm text-gray-400 mb-1.5">Describe tu proyecto *</label>
        <textarea
          value={form.description}
          onChange={(e) => update('description', e.target.value)}
          placeholder="Cuéntanos qué necesitas: medidas, materiales, acabados, fechas, etc."
          rows={4}
          className={cn(inputClass, 'resize-none')}
        />
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-md bg-red-500/10 border border-red-500/30">
          <AlertCircle className="text-red-400 mt-0.5 flex-shrink-0" size={16} />
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className={cn(
          'w-full flex items-center justify-center gap-2 px-6 py-4 rounded-lg font-bold text-base transition-all',
          'bg-gradient-to-r from-neon-pink to-neon-cyan text-white hover:opacity-90',
          'disabled:opacity-60 disabled:cursor-wait'
        )}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="animate-spin" size={20} /> Enviando...
          </>
        ) : (
          <>
            <Send size={20} /> Solicitar presupuesto
          </>
        )}
      </button>

      <p className="text-xs text-gray-500 text-center">
        Respuesta en 24h laborables. Sin compromiso.
      </p>
    </form>
  );
}
