import { NextRequest, NextResponse } from 'next/server';

/**
 * Proxy seguro para la Storefront API de Shopify.
 *
 * El token NUNCA sale del servidor. El cliente envía la query GraphQL
 * a este endpoint y este la reenvía a Shopify con las credenciales.
 * Esto evita que el token se pueda extraer del bundle JS del navegador.
 *
 * Rate limiting básico (por IP) para evitar abuso.
 */

const SHOPIFY_STORE_DOMAIN = process.env.SHOPIFY_STORE_DOMAIN || '';
const SHOPIFY_STOREFRONT_TOKEN = process.env.SHOPIFY_STOREFRONT_TOKEN || '';
const SHOPIFY_API_VERSION = '2024-01';

// Rate limiting en memoria (simplificado; en producción usar Redis/Upstash)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 30; // peticiones
const RATE_WINDOW = 60_000; // 1 minuto

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW });
    return false;
  }
  entry.count++;
  return entry.count > RATE_LIMIT;
}

// Queries/mutations permitidas (whitelist para evitar que un atacante consulte cosas no previstas)
const ALLOWED_OPERATIONS = [
  'GetProducts',
  'GetProduct',
  'CreateCart',
  'AddToCart',
  'UpdateCart',
  'RemoveFromCart',
  'GetCart',
];

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      'unknown';

    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: 'Demasiadas solicitudes. Inténtalo en un momento.' },
        { status: 429 }
      );
    }

    // Verificar configuración
    if (!SHOPIFY_STORE_DOMAIN || !SHOPIFY_STOREFRONT_TOKEN) {
      return NextResponse.json(
        { error: 'Shopify no está configurado', data: null },
        { status: 503 }
      );
    }

    const body = await request.json();
    const { query, variables, operationName } = body;

    if (!query || typeof query !== 'string') {
      return NextResponse.json({ error: 'Query inválida' }, { status: 400 });
    }

    // Verificar que la operación esté permitida
    if (operationName && !ALLOWED_OPERATIONS.includes(operationName)) {
      return NextResponse.json({ error: 'Operación no permitida' }, { status: 403 });
    }

    // Llamada a Shopify (server-side, token seguro)
    const endpoint = `https://${SHOPIFY_STORE_DOMAIN}/api/${SHOPIFY_API_VERSION}/graphql.json`;

    const shopifyResponse = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': SHOPIFY_STOREFRONT_TOKEN,
      },
      body: JSON.stringify({ query, variables }),
    });

    if (!shopifyResponse.ok) {
      return NextResponse.json(
        { error: `Shopify respondió con ${shopifyResponse.status}` },
        { status: shopifyResponse.status }
      );
    }

    const data = await shopifyResponse.json();

    return NextResponse.json(data, {
      status: 200,
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
      },
    });
  } catch (error) {
    console.error('Shopify proxy error:', error);
    return NextResponse.json(
      { error: 'Error interno del proxy de Shopify' },
      { status: 500 }
    );
  }
}
