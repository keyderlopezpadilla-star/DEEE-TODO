import { Metadata } from 'next';
import { requireAdmin } from '@/lib/utils/adminAuth';
import AdminLayout from '@/components/admin/AdminLayout';
import Card from '@/components/ui/Card';
import { Package, ExternalLink } from 'lucide-react';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Gestión de Pedidos - Admin - DEEE TODO',
  description: 'Gestiona todos los pedidos de la tienda',
};

export default async function OrdersManagementPage() {
  await requireAdmin();

  return (
    <AdminLayout>
      <div className="max-w-5xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Gestión de Pedidos</h1>
          <p className="text-gray-400">
            Los pedidos de la tienda se gestionan directamente desde Shopify.
          </p>
        </div>

        {/* Info Card */}
        <Card className="text-center py-16">
          <Package size={64} className="mx-auto text-gray-600 mb-6" />
          <h2 className="text-2xl font-bold mb-3">Pedidos en Shopify</h2>
          <p className="text-gray-400 mb-8 max-w-lg mx-auto">
            Todos los pedidos realizados a través de la tienda (carrito + checkout) aparecen
            directamente en tu panel de administración de Shopify, donde puedes gestionarlos,
            cambiar su estado y ver los detalles de pago y envío.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href="https://deeetodo.myshopify.com/admin/orders"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-neon-cyan text-dark font-semibold hover:bg-neon-cyan/90 transition-all"
            >
              <ExternalLink size={18} />
              Ver pedidos en Shopify
            </a>
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-dark-accent text-gray-400 hover:text-foreground hover:border-gray-500 font-medium transition-all"
            >
              ← Volver al Dashboard
            </Link>
          </div>
        </Card>

        {/* Personalizador orders info */}
        <Card className="mt-6">
          <div className="flex items-start gap-4 p-2">
            <Package size={24} className="text-neon-pink flex-shrink-0 mt-1" />
            <div>
              <h3 className="font-semibold mb-1">Pedidos del personalizador</h3>
              <p className="text-sm text-gray-400">
                Los pedidos realizados desde el editor &quot;Editar tu copia&quot; llegan a tu email
                ({process.env.ORDER_EMAIL_TO || 'info@deeetodo.com'}) con el diseño y archivos adjuntos.
                {process.env.WHATSAPP_TOKEN ? ' También se envían por WhatsApp.' : ''}
              </p>
            </div>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
}
