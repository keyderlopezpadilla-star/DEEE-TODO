/**
 * Shopify Admin API Client — SERVER-SIDE ONLY
 *
 * Permite leer pedidos, clientes y productos desde el panel de administración.
 * Usa el Admin API Access Token (distinto al Storefront token).
 *
 * Requiere: SHOPIFY_ADMIN_TOKEN en las variables de entorno.
 * Se obtiene creando una "Custom App" en Shopify Admin → Configuración → Apps.
 */

const SHOPIFY_STORE_DOMAIN = process.env.SHOPIFY_STORE_DOMAIN || '';
const SHOPIFY_ADMIN_TOKEN = process.env.SHOPIFY_ADMIN_TOKEN || '';
const ADMIN_API_VERSION = '2024-01';

export function isAdminApiConfigured(): boolean {
  return Boolean(SHOPIFY_STORE_DOMAIN && SHOPIFY_ADMIN_TOKEN);
}

async function adminFetch<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  if (!isAdminApiConfigured()) {
    throw new Error('Shopify Admin API no configurada');
  }

  const endpoint = `https://${SHOPIFY_STORE_DOMAIN}/admin/api/${ADMIN_API_VERSION}/graphql.json`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': SHOPIFY_ADMIN_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
    next: { revalidate: 30 },
  });

  if (!res.ok) {
    throw new Error(`Shopify Admin API error: ${res.status} ${res.statusText}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(json.errors[0].message);
  }
  return json.data as T;
}

// ======================= PEDIDOS =======================

export interface ShopifyOrder {
  id: string;
  name: string; // "#1001"
  createdAt: string;
  totalPriceSet: { shopMoney: { amount: string; currencyCode: string } };
  displayFinancialStatus: string;
  displayFulfillmentStatus: string;
  customer: { firstName: string; lastName: string; email: string } | null;
  lineItems: { edges: { node: { title: string; quantity: number } }[] };
}

export async function getOrders(first = 25): Promise<ShopifyOrder[]> {
  const query = `
    query GetOrders($first: Int!) {
      orders(first: $first, sortKey: CREATED_AT, reverse: true) {
        edges {
          node {
            id
            name
            createdAt
            totalPriceSet { shopMoney { amount currencyCode } }
            displayFinancialStatus
            displayFulfillmentStatus
            customer { firstName lastName email }
            lineItems(first: 5) { edges { node { title quantity } } }
          }
        }
      }
    }
  `;

  const data = await adminFetch<any>(query, { first });
  return data.orders.edges.map((e: any) => e.node);
}

// ======================= ESTADÍSTICAS =======================

export interface ShopStats {
  totalOrders: number;
  totalRevenue: number;
  pendingOrders: number;
  fulfilledOrders: number;
  totalCustomers: number;
  totalProducts: number;
}

export async function getShopStats(): Promise<ShopStats> {
  const query = `
    query ShopStats {
      ordersCount { count }
      orders(first: 50, sortKey: CREATED_AT, reverse: true) {
        edges {
          node {
            totalPriceSet { shopMoney { amount } }
            displayFulfillmentStatus
          }
        }
      }
      customersCount { count }
      productsCount { count }
    }
  `;

  const data = await adminFetch<any>(query);

  const orders = data.orders.edges.map((e: any) => e.node);
  const totalRevenue = orders.reduce(
    (sum: number, o: any) => sum + parseFloat(o.totalPriceSet.shopMoney.amount),
    0
  );
  const pendingOrders = orders.filter(
    (o: any) => o.displayFulfillmentStatus === 'UNFULFILLED'
  ).length;
  const fulfilledOrders = orders.filter(
    (o: any) => o.displayFulfillmentStatus === 'FULFILLED'
  ).length;

  return {
    totalOrders: data.ordersCount?.count ?? orders.length,
    totalRevenue,
    pendingOrders,
    fulfilledOrders,
    totalCustomers: data.customersCount?.count ?? 0,
    totalProducts: data.productsCount?.count ?? 0,
  };
}

// ======================= CLIENTES =======================

export interface ShopifyCustomer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  ordersCount: string;
  totalSpentV2: { amount: string; currencyCode: string };
  createdAt: string;
}

export async function getCustomers(first = 25): Promise<ShopifyCustomer[]> {
  const query = `
    query GetCustomers($first: Int!) {
      customers(first: $first, sortKey: CREATED_AT, reverse: true) {
        edges {
          node {
            id
            firstName
            lastName
            email
            ordersCount
            totalSpentV2 { amount currencyCode }
            createdAt
          }
        }
      }
    }
  `;

  const data = await adminFetch<any>(query, { first });
  return data.customers.edges.map((e: any) => e.node);
}
