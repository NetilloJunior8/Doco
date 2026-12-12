import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { CartItem } from '../models/catalog.models';
import { formatMxn } from '../utils/formatters';

export interface CustomerShippingInfo {
  name: string;
  phone: string;
  city: string;
  state: string;
  postalCode: string;
  address: string;
  notes?: string;
  orderNumber?: string;
  isMexico?: boolean;
  countryOrRegion?: string;
}

@Injectable({ providedIn: 'root' })
export class WhatsAppService {
  readonly phoneNumber = environment.whatsappPhone || '526672033174';
  readonly displayPhone = '667 203 3174';
  readonly fullDisplayPhone = '+52 667 203 3174';

  /**
   * Generates a clean, high-conversion WhatsApp link for direct cart checkout or reservation.
   */
  generateCartCheckoutUrl(
    items: CartItem[],
    subtotal: number = 0,
    shipping: number = 0,
    total: number = 0,
    customer?: CustomerShippingInfo
  ): string {
    const lines: string[] = [];

    lines.push(`*CONSULTA THEDOCOO ARCHIVE // CULIACÁN, SIN*`);
    lines.push('----------------------------------------');

    if (customer) {
      const originLabel =
        customer.isMexico === false
          ? 'Otro estado o país (Envío)'
          : 'Culiacán, Sinaloa (Entrega local)';
      lines.push(`*ORIGEN DEL PEDIDO:* ${originLabel}`);
      if (customer.countryOrRegion?.trim()) {
        lines.push(`*Ubicación / Referencia:* ${customer.countryOrRegion.trim()}`);
      }
      if (customer.name?.trim()) {
        lines.push(`*Cliente:* ${customer.name.trim()}`);
      }
      if (customer.phone?.trim()) lines.push(`*Tel:* ${customer.phone.trim()}`);
      if (customer.address?.trim()) lines.push(`*Dirección:* ${customer.address.trim()}`);
      if (customer.notes?.trim()) lines.push(`*Notas:* ${customer.notes.trim()}`);
      lines.push('----------------------------------------');
    }

    lines.push('*PIEZAS SOLICITADAS:*');
    let computedTotal = 0;
    items.forEach((item, idx) => {
      const unitPrice = item.product.priceMxn > 0 ? item.product.priceMxn : 0;
      const lineTotal = unitPrice * item.quantity;
      computedTotal += lineTotal;
      const priceLabel = unitPrice > 0 ? ` | Precio: ${formatMxn(unitPrice)}` : '';
      lines.push(
        `${idx + 1}. *${item.product.title}* [${item.product.sku}]\n   Talla: ${item.product.sizeLabel} | Cant: ${item.quantity}${priceLabel}`
      );
    });

    const finalTotal = total > 0 ? total : subtotal > 0 ? subtotal : computedTotal;
    if (finalTotal > 0) {
      lines.push('----------------------------------------');
      lines.push(`*TOTAL ESTIMADO:* ${formatMxn(finalTotal)} MXN`);
    }

    lines.push('----------------------------------------');
    lines.push(
      'Hola Thedocoo, me interesan estas piezas del archivo. ¿Podemos confirmar disponibilidad y envío o entrega?'
    );

    const message = lines.join('\n');
    return this.buildUrl(message);
  }

  /**
   * Generates an instant inquiry link for an individual garment.
   */
  generatePieceInquiryUrl(pieceTitle: string, sku: string, size: string, priceMxn?: number): string {
    const pricePart = priceMxn && priceMxn > 0 ? ` (${formatMxn(priceMxn)} MXN)` : '';
    const text = `Hola Thedocoo! Me interesa la pieza *${pieceTitle}* [${sku}] (Talla ${size})${pricePart} del catálogo. ¿Sigue disponible para apartar o enviar?`;
    return this.buildUrl(text);
  }

  /**
   * General inquiry / direct personal stylist chat.
   */
  generateGeneralInquiryUrl(): string {
    const text = 'Hola Thedocoo! Me gustaría consultar disponibilidad de piezas en el showroom / catálogo de Culiacán.';
    return this.buildUrl(text);
  }

  /**
   * Opens the formatted WhatsApp link in a new window/tab safely.
   */
  openUrl(url: string): void {
    if (typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }

  private buildUrl(message: string): string {
    return `https://wa.me/${this.phoneNumber}?text=${encodeURIComponent(message)}`;
  }
}
