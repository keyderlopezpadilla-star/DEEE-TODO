/**
 * Cliente Shopify para el NAVEGADOR.
 *
 * Llama al proxy interno /api/shopify (que guarda el token en el servidor).
 * De esta forma el token de Storefront NUNCA se expone en el bundle del cliente.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function proxyFetch<T>(query: string, variables: Record<string, any> = {}, operationName?: string): Promise<T> {
  const res = await fetch('/api/shopify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables, operationName }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `Proxy error ${res.status}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(json.errors[0].message);
  }
  return json.data as T;
}

// ======================= PRODUCTOS =======================

export async function getProductsClient(limit = 50) {
  const query = `
    query GetProducts($first: Int!) {
      products(first: $first) {
        edges {
          node {
            id
            title
            description
            handle
            availableForSale
            priceRange { minVariantPrice { amount currencyCode } }
            compareAtPriceRange { minVariantPrice { amount currencyCode } }
            images(first: 5) { edges { node { id url altText } } }
            variants(first: 10) {
              edges {
                node {
                  id title availableForSale
                  price { amount currencyCode }
                  selectedOptions { name value }
                }
              }
            }
            tags
            productType
          }
        }
      }
    }
  `;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = await proxyFetch<any>(query, { first: limit }, 'GetProducts');

  return data.products.edges.map((edge: any) => ({
    id: edge.node.id,
    title: edge.node.title,
    description: edge.node.description,
    handle: edge.node.handle,
    price: parseFloat(edge.node.priceRange.minVariantPrice.amount),
    compareAtPrice: edge.node.compareAtPriceRange?.minVariantPrice?.amount
      ? parseFloat(edge.node.compareAtPriceRange.minVariantPrice.amount)
      : undefined,
    images: edge.node.images.edges.map((img: any) => ({
      id: img.node.id,
      url: img.node.url,
      altText: img.node.altText,
    })),
    variants: edge.node.variants.edges.map((v: any) => ({
      id: v.node.id,
      title: v.node.title,
      price: parseFloat(v.node.price.amount),
      available: v.node.availableForSale,
      selectedOptions: v.node.selectedOptions,
    })),
    category: edge.node.productType,
    tags: edge.node.tags,
    available: edge.node.availableForSale,
  }));
}

// ======================= CARRITO =======================

export async function createCartClient() {
  const query = `
    mutation CreateCart {
      cartCreate {
        cart { id checkoutUrl totalQuantity cost { totalAmount { amount currencyCode } } }
        userErrors { field message }
      }
    }
  `;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = await proxyFetch<any>(query, {}, 'CreateCart');
  if (data.cartCreate.userErrors.length) throw new Error(data.cartCreate.userErrors[0].message);
  return data.cartCreate.cart;
}

export async function addToCartClient(cartId: string, lines: Array<{ merchandiseId: string; quantity: number }>) {
  const query = `
    mutation AddToCart($cartId: ID!, $lines: [CartLineInput!]!) {
      cartLinesAdd(cartId: $cartId, lines: $lines) {
        cart {
          id checkoutUrl totalQuantity
          lines(first: 100) {
            edges { node { id quantity merchandise { ... on ProductVariant { id title price { amount currencyCode } product { title images(first:1) { edges { node { url altText } } } } } } } }
          }
          cost { totalAmount { amount currencyCode } }
        }
        userErrors { field message }
      }
    }
  `;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = await proxyFetch<any>(query, { cartId, lines }, 'AddToCart');
  if (data.cartLinesAdd.userErrors.length) throw new Error(data.cartLinesAdd.userErrors[0].message);
  return data.cartLinesAdd.cart;
}

export async function updateCartClient(cartId: string, lines: Array<{ id: string; quantity: number }>) {
  const query = `
    mutation UpdateCart($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
      cartLinesUpdate(cartId: $cartId, lines: $lines) {
        cart {
          id totalQuantity
          lines(first: 100) { edges { node { id quantity } } }
          cost { totalAmount { amount currencyCode } }
        }
        userErrors { field message }
      }
    }
  `;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = await proxyFetch<any>(query, { cartId, lines }, 'UpdateCart');
  if (data.cartLinesUpdate.userErrors.length) throw new Error(data.cartLinesUpdate.userErrors[0].message);
  return data.cartLinesUpdate.cart;
}

export async function removeFromCartClient(cartId: string, lineIds: string[]) {
  const query = `
    mutation RemoveFromCart($cartId: ID!, $lineIds: [ID!]!) {
      cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
        cart {
          id totalQuantity
          lines(first: 100) { edges { node { id } } }
          cost { totalAmount { amount currencyCode } }
        }
        userErrors { field message }
      }
    }
  `;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = await proxyFetch<any>(query, { cartId, lineIds }, 'RemoveFromCart');
  if (data.cartLinesRemove.userErrors.length) throw new Error(data.cartLinesRemove.userErrors[0].message);
  return data.cartLinesRemove.cart;
}

export async function getCartClient(cartId: string) {
  const query = `
    query GetCart($cartId: ID!) {
      cart(id: $cartId) {
        id checkoutUrl totalQuantity
        lines(first: 100) {
          edges { node { id quantity merchandise { ... on ProductVariant { id title price { amount currencyCode } product { id title handle images(first:1) { edges { node { url altText } } } } } } } }
        }
        cost { totalAmount { amount currencyCode } subtotalAmount { amount currencyCode } }
      }
    }
  `;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = await proxyFetch<any>(query, { cartId }, 'GetCart');
  return data.cart;
}
