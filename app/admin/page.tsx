import { Metadata } from 'next';
import { requireAdmin } from '@/lib/utils/adminAuth';
import AdminLayout from '@/components/admin/AdminLayout';
import Card from '@/components/ui/Card';
import {
  Users,
  Package,
  TrendingUp,
  ShoppingCart,
  DollarSign,
  Clock,
  AlertCircle,
  ExternalLink,
  Boxes,
} from 'lucide-react';
import { getShopStats, getOrders, isAdminApiConfigured } from '@/lib/api/shopifyAdmin';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Admin Dashboard - DEEE TODO',
  description: 'Panel de administración de DEEE TODO',
};

export const revalidate = 30;

export default async function AdminDashboard() {
  await requireAdmin();

  const adminConfigured = isAdminApiConfigured();
  let stats = { totalOrders: 0, totalRevenue: 0, pendingOrders: 0, fulfilledOrders: 0, totalCustomers: 0, totalProducts: 0 };
  let recentOrders: any[] = [];

  if (adminConfigured) {
    try {
      stats = await getShopStats();
      recentOrders = await getOrders(5);
    } catch (err) {
      console.error('Error fetching Shopify Admin data:', err);
    }
  }

  return (
    <AdminLayout>
      <div className="max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Dashboard</h1>
          <p className="text-gray-400">
            Resumen general del negocio
            {adminConfigured && ' — datos en tiempo real de Shopify'}
          </p>
        </div>

        {/* Config notice */}
        {!adminConfigured && (
          <Card className="mb-8 border-yellow-500/30 bg-yellow-500/5">
            <div className="flex items-start gap-3">
              <AlertCircle className="text-yellow-500 flex-shrink-0 mt-0.5" size={20} />
              <div>
                <p className="font-semibold text-yellow-400 mb-1">Admin API no configurada</p>
                <p className="text-sm text-gray-400">
                  Para ver datos reales de Shopify aquí, añade <code className="text-neon-cyan">SHOPIFY_ADMIN_TOKEN</code> a tus
                  variables de entorno. Créalo en Shopify Admin → Configuración → Apps y canales → Desarrollar apps → Create app → Admin API access token.
                </p>
              </div>
            </div>
          </Card>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card hover>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400 mb-1">Clientes</p>
                <p className="text-3xl font-bold text-neon-cyan">{stats.totalCustomers}</p>
              </div>
              <div className="p-3 glass rounded-lg">
                <Users className="text-neon-cyan" size={32} />
              </div>
            </div>
          </Card>

          <Card hover>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400 mb-1">Pedidos</p>
                <p className="text-3xl font-bold text-neon-pink">{stats.totalOrders}</p>
              </div>
              <div className="p-3 glass rounded-lg">
                <Package className="text-neon-pink" size={32} />
              </div>
            </div>
          </Card>

          <Card hover>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400 mb-1">Ingresos</p>
                <p className="text-3xl font-bold text-green-500">
                  {stats.totalRevenue.toFixed(2)}€
                </p>
              </div>
              <div className="p-3 glass rounded-lg">
                <DollarSign className="text-green-500" size={32} />
              </div>
            </div>
          </Card>

          <Card hover>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400 mb-1">Productos</p>
                <p className="text-3xl font-bold text-neon-purple">{stats.totalProducts}</p>
              </div>
              <div className="p-3 glass rounded-lg">
                <Boxes className="text-neon-purple" size={32} />
              </div>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Orders from Shopify */}
          <Card>
            <h2 className="text-2xl font-bold mb-6 flex items-center">
              <Clock className="text-neon-cyan mr-2" size={24} />
              Últimos Pedidos
            </h2>
            {recentOrders.length > 0 ? (
              <div className="space-y-3">
                {recentOrders.map((order: any) => (
                  <div
                    key={order.id}
                    className="flex items-center justify-between p-3 glass rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-neon-cyan/10 rounded-lg">
                        <ShoppingCart className="text-neon-cyan" size={16} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{order.name}</p>
                        <p className="text-xs text-gray-500">
                          {order.customer
                            ? `${order.customer.firstName || ''} ${order.customer.lastName || ''}`.trim() || order.customer.email
                            : 'Cliente'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-neon-cyan">
                        {parseFloat(order.totalPriceSet.shopMoney.amount).toFixed(2)}€
                      </p>
                      <p className="text-[10px] text-gray-500">
                        {new Date(order.createdAt).toLocaleDateString('es-ES')}
                      </p>
                    </div>
                  </div>
                ))}
                <Link
                  href="/admin/pedidos"
                  className="block text-center text-sm text-neon-cyan hover:text-neon-pink transition-colors pt-2"
                >
                  Ver todos los pedidos →
                </Link>
              </div>
            ) : (
              <p className="text-gray-500 text-sm text-center py-6">
                {adminConfigured ? 'Aún no hay pedidos.' : 'Configura el Admin API para ver los pedidos.'}
              </p>
            )}
          </Card>

          {/* Quick Actions */}
          <Card>
            <h2 className="text-2xl font-bold mb-6 flex items-center">
              <TrendingUp className="text-neon-pink mr-2" size={24} />
              Acciones Rápidas
            </h2>
            <div className="space-y-3">
              <Link
                href="/admin/pedidos"
                className="block p-4 glass hover:bg-dark-lighter rounded-lg transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Ver Pedidos</span>
                  <Package className="text-neon-pink" size={20} />
                </div>
                <p className="text-sm text-gray-400 mt-1">
                  Gestionar pedidos y envíos
                </p>
              </Link>

              <a
                href="https://deeetodo.myshopify.com/admin/products"
                target="_blank"
                rel="noopener noreferrer"
                className="block p-4 glass hover:bg-dark-lighter rounded-lg transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Gestionar Productos</span>
                  <ExternalLink className="text-neon-cyan" size={20} />
                </div>
                <p className="text-sm text-gray-400 mt-1">
                  Añadir, editar o eliminar productos en Shopify
                </p>
              </a>

              <a
                href="https://deeetodo.myshopify.com/admin/customers"
                target="_blank"
                rel="noopener noreferrer"
                className="block p-4 glass hover:bg-dark-lighter rounded-lg transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Ver Clientes</span>
                  <Users className="text-neon-cyan" size={20} />
                </div>
                <p className="text-sm text-gray-400 mt-1">
                  Clientes registrados y sus compras
                </p>
              </a>

              <Link
                href="/admin/configuracion"
                className="block p-4 glass hover:bg-dark-lighter rounded-lg transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Configuración</span>
                  <TrendingUp className="text-neon-cyan" size={20} />
                </div>
                <p className="text-sm text-gray-400 mt-1">
                  Ajustes del sitio
                </p>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}
