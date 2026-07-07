import { Metadata } from 'next';
import MainLayout from '@/components/layout/MainLayout';
import ProductCatalog from '@/components/sections/ProductCatalog';
import { getProducts } from '@/lib/api/shopify';
import { Store, ShoppingBag } from 'lucide-react';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Tienda Online - DEEE TODO',
  description: 'Compra online productos personalizados: camisetas DTF, tazas sublimadas, carteles, vinilos y mucho más. Envío rápido a toda España.',
};

export const revalidate = 60;

export default async function ShopPage() {
  const products = await getProducts(50);
  const userDiscountPercentage = 0;

  return (
    <MainLayout showParticles={false}>
      {/* Page Header */}
      <section className="py-12 glass border-b border-white/10">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center space-x-2 glass rounded-full px-6 py-2 mb-6">
              <Store className="text-neon-cyan" size={20} />
              <span className="text-sm font-medium">Tienda Online</span>
            </div>
            
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Explora nuestros{' '}
              <span className="text-neon-pink">productos</span>
            </h1>
            
            <p className="text-lg text-gray-400">
              Productos de alta calidad listos para personalizar. 
              Impresión profesional con entrega rápida.
            </p>
          </div>
        </div>
      </section>

      {/* Product Catalog */}
      {products && products.length > 0 ? (
        <ProductCatalog 
          products={products} 
          userDiscountPercentage={userDiscountPercentage}
        />
      ) : (
        <section className="py-20">
          <div className="container mx-auto px-4 text-center">
            <ShoppingBag size={64} className="mx-auto text-gray-600 mb-6" />
            <h2 className="text-2xl font-bold mb-3">Pronto disponible</h2>
            <p className="text-gray-400 max-w-md mx-auto mb-8">
              Estamos preparando nuestros productos. Mientras tanto, puedes personalizar tu propio diseño.
            </p>
            <Link
              href="/personalizar"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-neon-pink text-white font-semibold hover:bg-neon-pink/90 transition-all"
            >
              Ir al personalizador
            </Link>
          </div>
        </section>
      )}
    </MainLayout>
  );
}
