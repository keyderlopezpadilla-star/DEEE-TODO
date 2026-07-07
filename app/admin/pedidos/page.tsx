import { Metadata } from 'next';
import { requireAdmin } from '@/lib/utils/adminAuth';
import AdminLayout from '@/components/admin/AdminLayout';
import Card from '@/components/ui/Card';
import { Package, Clock, Truck, CheckCircle, ExternalLink, AlertCircle } from 'lucide-react';
import { getOrders, isAdminApiConfigured, type ShopifyOrder } from '@/lib/api/shopifyAdmin';

export const metadata: Metadata = {
  title: 'Gestión de Pedidos - Admin - DEEE TODO',
  description: 'Gestiona todos los pedidos de la tienda',
};

export const revalidate = 30;

const fulfillmentBadge: Record<string, { label: string; color: string; icon: any }> = {
  UNFULFILLED: { label: 'Pendiente', color: 'text-yellow-500 bg-yellow-500/10', icon: Clock },
  IN_PROGRESS: { label: 'En proceso', color: 'text-blue-500 bg-blue-500/10', icon: Package },
  FULFILLED: { label: 'Enviado', color: 'text-green-500 bg-green-500/10', icon: CheckCircle },
  PARTIALLY_FULFILLED: { label: 'Parcial', color: 'text-neon-cyan bg-neon-cyan/10', icon: Truck },
};

export default async function OrdersManagementPage() {
  await requireAdmin();

  const adminConfigured = isAdminApiConfigured();
  let orders: ShopifyOrder[] = [];

  if (adminConfigured) {
    try {
      orders = await getOrders(50);
    } catch (err) {
      console.error('Error fetching orders:', err);
    }
  }

  const totalRevenue = orders.reduce(
    (sum, o) => sum + parseFloat(o.totalPriceSet.shopMoney.amount),
    0
  );

  return (
    <AdminLayout>
      <div className="max-w-7xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-bold mb-2">Gestión de Pedidos</h1>
            <p className="text-gray-400">
              {orders.length} pedido(s) • Ingresos: {totalRevenue.toFixed(2)}€
            </p>
          </div>
          <a
            href="https://deeetodo.myshopify.com/admin/orders"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-neon-cyan/10 border border-neon-cyan/40 text-neon-cyan hover:bg-neon-cyan/20 text-sm font-semibold transition-all"
          >
            <ExternalLink size={16} /> Abrir en Shopify
          </a>
        </div>

        {/* Config notice */}
        {!adminConfigured && (
          <Card className="mb-8 border-yellow-500/30 bg-yellow-500/5">
            <div className="flex items-start gap-3">
              <AlertCircle className="text-yellow-500 flex-shrink-0 mt-0.5" size={20} />
              <div>
                <p className="font-semibold text-yellow-400 mb-1">Admin API no configurada</p>
                <p className="text-sm text-gray-400">
                  Para ver los pedidos aquí, añade <code className="text-neon-cyan">SHOPIFY_ADMIN_TOKEN</code> a tu entorno.
                  Shopify Admin → Configuración → Apps y canales → Desarrollar apps → Create app → Admin API con permisos de lectura en &quot;Orders&quot;.
                </p>
              </div>
            </div>
          </Card>
        )}

        {/* Stats */}
        {orders.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <Card>
              <div className="flex items-center space-x-3">
                <Clock className="text-yellow-500" size={24} />
                <div>
                  <p className="text-2xl font-bold">
                    {orders.filter((o) => o.displayFulfillmentStatus === 'UNFULFILLED').length}
                  </p>
                  <p className="text-xs text-gray-400">Pendientes</p>
                </div>
              </div>
            </Card>
            <Card>
              <div className="flex items-center space-x-3">
                <Package className="text-blue-500" size={24} />
                <div>
                  <p className="text-2xl font-bold">
                    {orders.filter((o) => o.displayFulfillmentStatus === 'IN_PROGRESS').length}
                  </p>
                  <p className="text-xs text-gray-400">En proceso</p>
                </div>
              </div>
            </Card>
            <Card>
              <div className="flex items-center space-x-3">
                <Truck className="text-neon-cyan" size={24} />
                <div>
                  <p className="text-2xl font-bold">
                    {orders.filter((o) => o.displayFulfillmentStatus === 'FULFILLED').length}
                  </p>
                  <p className="text-xs text-gray-400">Enviados</p>
                </div>
              </div>
            </Card>
            <Card>
              <div className="flex items-center space-x-3">
                <CheckCircle className="text-green-500" size={24} />
                <div>
                  <p className="text-2xl font-bold">{orders.length}</p>
                  <p className="text-xs text-gray-400">Total</p>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Orders Table */}
        {orders.length > 0 ? (
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Pedido</th>
                    <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Cliente</th>
                    <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Productos</th>
                    <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Total</th>
                    <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Estado</th>
                    <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Fecha</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => {
                    const badge = fulfillmentBadge[order.displayFulfillmentStatus] || fulfillmentBadge.UNFULFILLED;
                    const BadgeIcon = badge.icon;
                    return (
                      <tr
                        key={order.id}
                        className="border-b border-white/5 hover:bg-dark-lighter transition-colors"
                      >
                        <td className="py-4 px-4">
                          <p className="font-semibold text-neon-cyan">{order.name}</p>
                        </td>
                        <td className="py-4 px-4">
                          <p className="font-medium text-sm">
                            {order.customer
                              ? `${order.customer.firstName || ''} ${order.customer.lastName || ''}`.trim()
                              : 'Invitado'}
                          </p>
                          <p className="text-xs text-gray-500">{order.customer?.email || ''}</p>
                        </td>
                        <td className="py-4 px-4">
                          <div className="text-sm text-gray-300">
                            {order.lineItems.edges.slice(0, 2).map((item: any, i: number) => (
                              <p key={i} className="truncate max-w-[180px]">
                                {item.node.quantity}× {item.node.title}
                              </p>
                            ))}
                            {order.lineItems.edges.length > 2 && (
                              <p className="text-xs text-gray-500">
                                +{order.lineItems.edges.length - 2} más
                              </p>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <span className="font-bold">
                            {parseFloat(order.totalPriceSet.shopMoney.amount).toFixed(2)}€
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${badge.color}`}>
                            <BadgeIcon size={12} />
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-sm text-gray-400">
                          {new Date(order.createdAt).toLocaleDateString('es-ES', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        ) : adminConfigured ? (
          <Card className="text-center py-16">
            <Package size={64} className="mx-auto text-gray-600 mb-4" />
            <p className="text-gray-400">Aún no hay pedidos en tu tienda.</p>
          </Card>
        ) : null}

        {/* Personalizador info */}
        <Card className="mt-6">
          <div className="flex items-start gap-4 p-2">
            <Package size={24} className="text-neon-pink flex-shrink-0 mt-1" />
            <div>
              <h3 className="font-semibold mb-1">Pedidos del personalizador</h3>
              <p className="text-sm text-gray-400">
                Los pedidos del editor &quot;Editar tu copia&quot; llegan directamente a tu email
                ({process.env.ORDER_EMAIL_TO || 'info@deeetodo.com'}) con diseño y archivos adjuntos.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
}
