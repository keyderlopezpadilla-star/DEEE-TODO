/**
 * Configuración global del sitio.
 */

// URL de la tienda Shopify (subdominio configurado en Shopify → Dominios).
// La tienda usa el storefront nativo de Shopify; la web solo enlaza a ella.
export const STORE_URL =
  process.env.NEXT_PUBLIC_STORE_URL || 'https://tienda.deeetodo.com';

/** URL de un producto concreto en la tienda de Shopify. */
export function storeProductUrl(handle?: string) {
  if (!handle) return STORE_URL;
  return `${STORE_URL}/products/${handle}`;
}
