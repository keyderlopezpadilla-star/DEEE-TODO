import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { z } from 'zod';
import { sanitizeString, sanitizeEmail, sanitizePhone, checkRateLimit } from '@/lib/utils/sanitize';
import {
  isWhatsAppConfigured,
  sendWhatsAppText,
  sendWhatsAppDocument,
} from '@/lib/integrations/whatsapp';

/**
 * Order Submission API - Sends customized product order via email with Nodemailer
 * Handles file attachments (design image + uploaded files)
 * Rate limited to 3 requests per 10 minutes per IP
 */

const orderSchema = z.object({
  customerName: z.string().min(2, 'El nombre debe tener al menos 2 caracteres'),
  customerEmail: z.string().email('Email inválido').optional().or(z.literal('')),
  customerPhone: z.string().optional(),
  channel: z.enum(['email', 'whatsapp']).optional(),
  serviceType: z.string().optional(),
  size: z.string(),
  colorMode: z.string().optional(),
  sides: z.string().optional(),
  orientation: z.string().optional(),
  material: z.string(),
  paperWeight: z.string().optional(),
  binding: z.string(),
  finish: z.string().optional(),
  copies: z.number().min(1),
  notes: z.string().optional(),
  paymentStatus: z.string().optional(),
  designImage: z.string().optional(), // Base64 data URL
});

export async function POST(request: NextRequest) {
  try {
    // Rate limiting - 3 requests per 10 minutes
    const ip = request.headers.get('x-forwarded-for') ||
      request.headers.get('x-real-ip') ||
      'unknown';
    const rateLimit = checkRateLimit(`order:${ip}`, 3, 10 * 60 * 1000);

    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Demasiadas solicitudes. Por favor, intenta más tarde.' },
        { status: 429 }
      );
    }

    const formData = await request.formData();

    // Extract order data from form
    const orderData = {
      customerName: formData.get('customerName') as string,
      customerEmail: formData.get('customerEmail') as string || '',
      customerPhone: formData.get('customerPhone') as string || '',
      channel: (formData.get('channel') as string) === 'whatsapp' ? 'whatsapp' : 'email',
      serviceType: formData.get('serviceType') as string || '',
      size: formData.get('size') as string,
      colorMode: formData.get('colorMode') as string || '',
      sides: formData.get('sides') as string || '',
      orientation: formData.get('orientation') as string || '',
      material: formData.get('material') as string,
      paperWeight: formData.get('paperWeight') as string || '',
      binding: formData.get('binding') as string,
      finish: formData.get('finish') as string || '',
      copies: parseInt(formData.get('copies') as string) || 1,
      notes: formData.get('notes') as string || '',
      paymentStatus: formData.get('paymentStatus') as string || '',
      designImage: formData.get('designImage') as string || '',
    };

    // Validate
    const validationResult = orderSchema.safeParse(orderData);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: validationResult.error.issues },
        { status: 400 }
      );
    }

    // Sanitize
    const data = {
      customerName: sanitizeString(validationResult.data.customerName),
      customerEmail: validationResult.data.customerEmail ? sanitizeEmail(validationResult.data.customerEmail) : '',
      customerPhone: sanitizePhone(validationResult.data.customerPhone || ''),
      channel: validationResult.data.channel || 'email',
      serviceType: sanitizeString(validationResult.data.serviceType || ''),
      size: sanitizeString(validationResult.data.size),
      colorMode: sanitizeString(validationResult.data.colorMode || ''),
      sides: sanitizeString(validationResult.data.sides || ''),
      orientation: sanitizeString(validationResult.data.orientation || ''),
      material: sanitizeString(validationResult.data.material),
      paperWeight: sanitizeString(validationResult.data.paperWeight || ''),
      binding: sanitizeString(validationResult.data.binding),
      finish: sanitizeString(validationResult.data.finish || ''),
      copies: validationResult.data.copies,
      notes: sanitizeString(validationResult.data.notes || ''),
      paymentStatus: sanitizeString(validationResult.data.paymentStatus || ''),
      designImage: validationResult.data.designImage || '',
    };

    const isPendingPayment = data.paymentStatus === 'pendiente';
    const paymentBanner = isPendingPayment
      ? `<div style="background:#7a0033;border:1px solid #ff007a;border-radius:8px;padding:14px;margin-bottom:16px;text-align:center;">
           <p style="margin:0;color:#fff;font-weight:bold;font-size:15px;">⏳ PEDIDO PENDIENTE DE PAGO</p>
           <p style="margin:6px 0 0;color:#ffb3d1;font-size:12px;">No producir hasta confirmar el pago del cliente.</p>
         </div>`
      : '';

    // Collect uploaded file attachments
    const attachments: { filename: string; content: Buffer; contentType: string }[] = [];

    // Process design image (Base64 -> Buffer)
    if (data.designImage && data.designImage.startsWith('data:image/')) {
      const matches = data.designImage.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
      if (matches) {
        const ext = matches[1];
        const buffer = Buffer.from(matches[2], 'base64');
        attachments.push({
          filename: `diseno-personalizado.${ext}`,
          content: buffer,
          contentType: `image/${ext}`,
        });
      }
    }

    // Process additional uploaded files
    const fileKeys = Array.from(formData.keys()).filter(key => key.startsWith('file_'));
    for (const key of fileKeys) {
      const file = formData.get(key) as File;
      if (file && file.size > 0) {
        const buffer = Buffer.from(await file.arrayBuffer());
        attachments.push({
          filename: file.name,
          content: buffer,
          contentType: file.type || 'application/octet-stream',
        });
      }
    }

    // Canales de entrega disponibles en el servidor
    const smtpConfigured = Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
    const waConfigured = isWhatsAppConfigured();
    let emailDelivered = false;
    let whatsappDelivered = false;

    // Configure Nodemailer transporter
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    // Build HTML email body
    const htmlBody = `
      <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; background: #1a1a2e; color: #ededed; padding: 30px; border-radius: 12px;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h1 style="color: #ff007a; margin: 0; font-size: 24px;">🎨 Nuevo Pedido Personalizado</h1>
          <p style="color: #888; margin-top: 8px;">DEEE TODO - Personalizador</p>
        </div>
        ${paymentBanner}
        
        <div style="background: rgba(0,240,255,0.1); border: 1px solid rgba(0,240,255,0.3); border-radius: 8px; padding: 16px; margin-bottom: 16px;">
          <h3 style="color: #00f0ff; margin: 0 0 12px 0;">👤 Datos del Cliente</h3>
          <p style="margin: 4px 0;"><strong>Nombre:</strong> ${data.customerName}</p>
          <p style="margin: 4px 0;"><strong>Email:</strong> ${data.customerEmail || 'No indicado'}</p>
          <p style="margin: 4px 0;"><strong>Teléfono:</strong> ${data.customerPhone || 'No indicado'}</p>
        </div>
        
        <div style="background: rgba(255,0,122,0.1); border: 1px solid rgba(255,0,122,0.3); border-radius: 8px; padding: 16px; margin-bottom: 16px;">
          <h3 style="color: #ff007a; margin: 0 0 12px 0;">📋 Detalles del Pedido</h3>
          ${data.serviceType ? `<p style="margin: 4px 0;"><strong>🛠️ Servicio:</strong> ${data.serviceType}</p>` : ''}
          <p style="margin: 4px 0;"><strong>📐 Formato:</strong> ${data.size}</p>
          ${data.colorMode ? `<p style="margin: 4px 0;"><strong>🌈 Color:</strong> ${data.colorMode}</p>` : ''}
          ${data.sides ? `<p style="margin: 4px 0;"><strong>📑 Caras:</strong> ${data.sides}</p>` : ''}
          ${data.orientation ? `<p style="margin: 4px 0;"><strong>🔄 Orientación:</strong> ${data.orientation}</p>` : ''}
          <p style="margin: 4px 0;"><strong>📄 Material:</strong> ${data.material}${data.paperWeight ? ` (${data.paperWeight})` : ''}</p>
          <p style="margin: 4px 0;"><strong>📖 Encuadernación:</strong> ${data.binding}</p>
          ${data.finish ? `<p style="margin: 4px 0;"><strong>✨ Acabado:</strong> ${data.finish}</p>` : ''}
          <p style="margin: 4px 0;"><strong>🔢 Copias:</strong> ${data.copies}</p>
          ${data.notes ? `<p style="margin: 4px 0;"><strong>📝 Notas:</strong> ${data.notes}</p>` : ''}
        </div>
        
        <div style="background: rgba(0,255,136,0.1); border: 1px solid rgba(0,255,136,0.3); border-radius: 8px; padding: 16px;">
          <h3 style="color: #00ff88; margin: 0 0 8px 0;">📎 Archivos Adjuntos</h3>
          <p style="margin: 0; color: #888;">${attachments.length} archivo(s) adjunto(s) a este email.</p>
        </div>
        
        <div style="text-align: center; margin-top: 24px; padding-top: 16px; border-top: 1px solid rgba(255,255,255,0.1);">
          <p style="color: #666; font-size: 12px; margin: 0;">Enviado desde el personalizador de DEEE TODO</p>
        </div>
      </div>
    `;

    // === Canal EMAIL (envío directo a la copistería con adjuntos) ===
    if (smtpConfigured) {
    await transporter.sendMail({
      from: `"DEEE TODO Pedidos" <${process.env.SMTP_USER || 'pedidos@deeetodo.com'}>`,
      to: process.env.ORDER_EMAIL_TO || 'info@deeetodo.com',
      ...(data.customerEmail ? { replyTo: data.customerEmail } : {}),
      subject: `${isPendingPayment ? '⏳ [PENDIENTE PAGO] ' : '🎨 '}Nuevo pedido - ${data.customerName} (${data.copies} copias, ${data.size})`,
      html: htmlBody,
      attachments: attachments.map((att) => ({
        filename: att.filename,
        content: att.content,
        contentType: att.contentType,
      })),
    });
    emailDelivered = true;
    }

    // Optionally send confirmation to customer
    if (smtpConfigured && data.customerEmail) {
      await transporter.sendMail({
        from: `"DEEE TODO" <${process.env.SMTP_USER || 'pedidos@deeetodo.com'}>`,
        to: data.customerEmail,
        subject: '✅ Tu pedido ha sido recibido - DEEE TODO',
        html: `
          <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; padding: 30px;">
            <h2 style="color: #ff007a;">¡Gracias por tu pedido, ${data.customerName}!</h2>
            <p>Hemos recibido tu diseño personalizado con los siguientes detalles:</p>
            <ul>
              ${data.serviceType ? `<li><strong>Servicio:</strong> ${data.serviceType}</li>` : ''}
              <li><strong>Formato:</strong> ${data.size}</li>
              ${data.colorMode ? `<li><strong>Color:</strong> ${data.colorMode}</li>` : ''}
              <li><strong>Material:</strong> ${data.material}${data.paperWeight ? ` (${data.paperWeight})` : ''}</li>
              <li><strong>Encuadernación:</strong> ${data.binding}</li>
              ${data.finish ? `<li><strong>Acabado:</strong> ${data.finish}</li>` : ''}
              <li><strong>Copias:</strong> ${data.copies}</li>
            </ul>
            <p>Te contactaremos en breve con el presupuesto final y plazo de entrega.</p>
            <p style="color: #888; font-size: 12px; margin-top: 24px;">— El equipo de DEEE TODO</p>
          </div>
        `,
      });
    }

    // === Canal WHATSAPP (opcional: envía el archivo directamente a la copistería) ===
    if (waConfigured) {
      const waSummary = [
        isPendingPayment ? '⏳ *PEDIDO PENDIENTE DE PAGO* (no producir hasta confirmar pago)' : '',
        '🎨 *NUEVO PEDIDO PERSONALIZADO — DEEE TODO*',
        `👤 ${data.customerName}`,
        data.customerPhone ? `📱 ${data.customerPhone}` : '',
        data.customerEmail ? `📧 ${data.customerEmail}` : '',
        '',
        data.serviceType ? `🛠️ Servicio: ${data.serviceType}` : '',
        `📐 Formato: ${data.size}`,
        data.colorMode ? `🌈 Color: ${data.colorMode}` : '',
        data.sides ? `📑 Caras: ${data.sides}` : '',
        data.orientation ? `🔄 Orientación: ${data.orientation}` : '',
        `📄 Material: ${data.material}${data.paperWeight ? ` (${data.paperWeight})` : ''}`,
        `📖 Encuadernación: ${data.binding}`,
        data.finish ? `✨ Acabado: ${data.finish}` : '',
        `🔢 Copias: ${data.copies}`,
        data.notes ? `📝 Notas: ${data.notes}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      try {
        await sendWhatsAppText(waSummary);
        for (const att of attachments) {
          await sendWhatsAppDocument(
            att.content,
            att.filename,
            att.contentType,
            `Diseño de ${data.customerName}`
          );
        }
        whatsappDelivered = true;
      } catch (waErr) {
        console.error('WhatsApp API error:', waErr);
        // No interrumpimos: si el email ya se envió, el pedido igualmente llegó.
      }
    }

    const delivered = emailDelivered || whatsappDelivered;

    if (!delivered) {
      // Ningún canal server-side disponible: el cliente usará el respaldo wa.me.
      return NextResponse.json(
        {
          success: false,
          delivered: false,
          fallback: true,
          message:
            'No hay un canal de envío configurado en el servidor. Se usará el respaldo de WhatsApp.',
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        delivered: true,
        channels: { email: emailDelivered, whatsapp: whatsappDelivered },
        message: whatsappDelivered
          ? 'Pedido enviado directamente al WhatsApp de la copistería con tus archivos.'
          : 'Pedido enviado correctamente. La copistería ha recibido tu diseño y archivos.',
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error('Order submission error:', error);

    return NextResponse.json(
      { error: 'Error al enviar el pedido. Por favor, intenta de nuevo o usa WhatsApp.' },
      { status: 500 }
    );
  }
}
