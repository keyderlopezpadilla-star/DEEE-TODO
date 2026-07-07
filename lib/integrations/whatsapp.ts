/**
 * Integración con la API de WhatsApp Business (Cloud API de Meta).
 *
 * Permite que el servidor envíe el pedido (texto + archivos) directamente al
 * WhatsApp de la copistería, sin que el cliente tenga que descargar ni adjuntar
 * nada manualmente.
 *
 * Es OPCIONAL: solo se activa si están configuradas las variables de entorno.
 * Si no lo están, el pedido se entrega igualmente por email (ver la ruta
 * /api/orders/submit) y se mantiene el enlace wa.me como respaldo.
 *
 * Variables de entorno necesarias:
 *   WHATSAPP_TOKEN            Token permanente de la app de WhatsApp Business
 *   WHATSAPP_PHONE_NUMBER_ID  ID del número emisor (Cloud API)
 *   WHATSAPP_TO               Número de la copistería que recibe el pedido (E.164, sin +)
 *   WHATSAPP_API_VERSION      (opcional) por defecto v21.0
 */

const API_VERSION = process.env.WHATSAPP_API_VERSION || 'v21.0';
const GRAPH_BASE = 'https://graph.facebook.com';

export function isWhatsAppConfigured(): boolean {
  return Boolean(
    process.env.WHATSAPP_TOKEN &&
      process.env.WHATSAPP_PHONE_NUMBER_ID &&
      process.env.WHATSAPP_TO
  );
}

function getConfig() {
  return {
    token: process.env.WHATSAPP_TOKEN as string,
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID as string,
    to: (process.env.WHATSAPP_TO as string).replace(/[^\d]/g, ''),
  };
}

/**
 * Sube un archivo a los servidores de Meta y devuelve el media id.
 */
async function uploadMedia(content: Buffer, filename: string, mimeType: string): Promise<string> {
  const { token, phoneNumberId } = getConfig();
  const form = new FormData();
  form.append('messaging_product', 'whatsapp');
  form.append('type', mimeType);
  form.append('file', new Blob([new Uint8Array(content)], { type: mimeType }), filename);

  const res = await fetch(`${GRAPH_BASE}/${API_VERSION}/${phoneNumberId}/media`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`WhatsApp media upload falló (${res.status}): ${detail}`);
  }
  const data = (await res.json()) as { id: string };
  return data.id;
}

async function sendMessage(payload: Record<string, unknown>): Promise<void> {
  const { token, phoneNumberId, to } = getConfig();
  const res = await fetch(`${GRAPH_BASE}/${API_VERSION}/${phoneNumberId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ messaging_product: 'whatsapp', to, ...payload }),
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`WhatsApp message falló (${res.status}): ${detail}`);
  }
}

/** Envía un mensaje de texto a la copistería. */
export async function sendWhatsAppText(body: string): Promise<void> {
  await sendMessage({ type: 'text', text: { preview_url: false, body } });
}

/** Sube y envía un documento/imagen a la copistería. */
export async function sendWhatsAppDocument(
  content: Buffer,
  filename: string,
  mimeType: string,
  caption?: string
): Promise<void> {
  const mediaId = await uploadMedia(content, filename, mimeType);
  const isImage = mimeType.startsWith('image/');
  if (isImage) {
    await sendMessage({ type: 'image', image: { id: mediaId, caption } });
  } else {
    await sendMessage({ type: 'document', document: { id: mediaId, filename, caption } });
  }
}
