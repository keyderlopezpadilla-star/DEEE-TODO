import { Metadata } from 'next';
import Link from 'next/link';
import MainLayout from '@/components/layout/MainLayout';
import ServicesSection from '@/components/sections/ServicesSection';
import { Zap, ArrowRight, Printer } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Servicios - DEEE TODO',
  description:
    'Todos nuestros servicios de copistería, impresión y personalización: fotocopias, DTF, sublimación, vinilos, cartelería, encuadernación, plastificado y más. Impresión profesional en Algemesí.',
};

export default function ServiciosPage() {
  return (
    <MainLayout showParticles={false}>
      {/* Header */}
      <section className="py-12 glass border-b border-white/10">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center space-x-2 glass rounded-full px-6 py-2 mb-6">
              <Zap className="text-neon-cyan" size={20} />
              <span className="text-sm font-medium">Nuestros Servicios</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Todo lo que podemos{' '}
              <span className="text-neon-pink">hacer por ti</span>
            </h1>
            <p className="text-lg text-gray-400">
              Desde una simple fotocopia hasta proyectos de gran formato. Tecnología profesional
              y atención cercana para cualquier idea que traigas.
            </p>
          </div>
        </div>
      </section>

      {/* Servicios */}
      <ServicesSection />

      {/* CTA final */}
      <section className="pb-20">
        <div className="container mx-auto px-4">
          <div className="glass rounded-2xl p-8 max-w-4xl mx-auto text-center">
            <Printer className="mx-auto text-neon-cyan mb-4" size={40} />
            <h2 className="text-2xl md:text-3xl font-bold mb-4">
              ¿Tienes una copia o diseño listo?
            </h2>
            <p className="text-gray-400 mb-6">
              Envíanoslo directamente desde el editor online o pídenos un presupuesto sin compromiso.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/personalizar"
                className="inline-flex items-center gap-2 bg-neon-pink text-white font-semibold px-8 py-4 rounded-lg hover:bg-neon-pink/90 transition-all shadow-lg shadow-neon-pink/30"
              >
                Enviar mi copia
                <ArrowRight size={20} />
              </Link>
              <Link
                href="/presupuesto"
                className="inline-flex items-center gap-2 border border-neon-cyan text-neon-cyan font-semibold px-8 py-4 rounded-lg hover:bg-neon-cyan hover:text-dark transition-all"
              >
                Pedir presupuesto
              </Link>
            </div>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
