import { Metadata } from 'next';
import MainLayout from '@/components/layout/MainLayout';
import QuoteForm from '@/components/sections/QuoteForm';
import { FileText, Clock, ShieldCheck, Phone } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Solicitar Presupuesto - DEEE TODO',
  description:
    'Pide presupuesto gratis y sin compromiso para tus impresiones, copias, cartelería, textil, vinilos y proyectos personalizados. Respuesta en 24 horas.',
};

export default function PresupuestoPage() {
  return (
    <MainLayout showParticles={false}>
      {/* Header */}
      <section className="py-12 glass border-b border-white/10">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center space-x-2 glass rounded-full px-6 py-2 mb-6">
              <FileText className="text-neon-cyan" size={20} />
              <span className="text-sm font-medium">Presupuesto sin compromiso</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Pide tu{' '}
              <span className="text-neon-pink">presupuesto</span>{' '}
              gratis
            </h1>
            <p className="text-lg text-gray-400">
              Cuéntanos qué necesitas y te enviamos un presupuesto a medida. Sin compromiso y
              con respuesta rápida.
            </p>
          </div>
        </div>
      </section>

      {/* Ventajas */}
      <section className="py-10">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto mb-10">
            {[
              { icon: Clock, title: 'Respuesta en 24h', desc: 'Días laborables' },
              { icon: ShieldCheck, title: 'Sin compromiso', desc: 'Presupuesto gratis' },
              { icon: Phone, title: 'Trato cercano', desc: 'Te asesoramos' },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <div key={i} className="glass rounded-xl p-5 flex items-center gap-3">
                  <div className="p-2.5 rounded-lg bg-neon-cyan/10">
                    <Icon className="text-neon-cyan" size={22} />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{item.title}</p>
                    <p className="text-xs text-gray-400">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Formulario */}
          <QuoteForm />

          {/* Alternativa WhatsApp */}
          <div className="text-center mt-8">
            <p className="text-sm text-gray-400 mb-3">¿Prefieres hablarlo directamente?</p>
            <a
              href="https://wa.me/34657666741"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-neon-green hover:text-neon-cyan font-medium transition-colors"
            >
              <Phone size={18} /> Escríbenos por WhatsApp
            </a>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
