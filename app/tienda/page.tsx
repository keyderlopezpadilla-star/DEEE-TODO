import { redirect } from 'next/navigation';
import { STORE_URL } from '@/lib/config';

/**
 * La tienda usa el storefront nativo de Shopify (tienda.deeetodo.com).
 * Esta ruta redirige allí para mantener compatibilidad con enlaces antiguos.
 */
export default function TiendaPage() {
  redirect(STORE_URL);
}
