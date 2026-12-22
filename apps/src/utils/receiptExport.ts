import type { StoreOrder } from '../types';
import { formatFCFA } from './logic';

function sanitizeAscii(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, ' ');
}

function escapePdfString(str: string): string {
  return sanitizeAscii(str)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Generates and downloads a crisp 2x high-DPI PNG photo of the thermal receipt.
 */
export function downloadReceiptPng(
  order: StoreOrder,
  clientName: string,
  newPointsBalance?: number
): void {
  const scale = 2;
  const width = 420;
  const itemRows = order.items.length;
  const height = 430 + itemRows * 26 + (order.redeemedPoints > 0 ? 24 : 0);

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.scale(scale, scale);

  // Subtle backdrop
  ctx.fillStyle = '#EFECE6';
  ctx.fillRect(0, 0, width, height);

  // Paper shape with serrated bottom edge
  const padX = 24;
  const paperTop = 20;
  const paperW = width - padX * 2;
  const paperBottom = height - 22;
  const teeth = 28;
  const toothW = paperW / teeth;
  const toothH = 6;

  ctx.save();
  ctx.shadowColor = 'rgba(20, 69, 47, 0.14)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(padX, paperTop);
  ctx.lineTo(padX + paperW, paperTop);
  ctx.lineTo(padX + paperW, paperBottom - toothH);
  for (let i = teeth - 1; i >= 0; i--) {
    const xRight = padX + (i + 1) * toothW;
    const xMid = padX + (i + 0.5) * toothW;
    const xLeft = padX + i * toothW;
    ctx.lineTo(xRight, paperBottom - toothH);
    ctx.lineTo(xMid, paperBottom);
    ctx.lineTo(xLeft, paperBottom - toothH);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Forest green top accent bar
  ctx.fillStyle = '#14452F';
  ctx.fillRect(padX, paperTop, paperW, 5);

  const left = padX + 22;
  const right = padX + paperW - 22;
  let y = paperTop + 34;

  // Brand Header
  ctx.fillStyle = '#14452F';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('TP BARBER · DOUALA', width / 2, y);

  y += 18;
  ctx.fillStyle = '#68635C';
  ctx.font = '500 10.5px "JetBrains Mono", monospace';
  ctx.fillText('Hotel Denver Plaza, Bonamoussadi', width / 2, y);

  y += 16;
  ctx.fillStyle = '#E86A17';
  ctx.font = '700 10.5px "JetBrains Mono", monospace';
  ctx.fillText('RECU DE PAIEMENT · PAYE', width / 2, y);

  // Dashed divider
  const drawDashedLine = (lineY: number) => {
    ctx.save();
    ctx.strokeStyle = 'rgba(35, 33, 30, 0.18)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(left, lineY);
    ctx.lineTo(right, lineY);
    ctx.stroke();
    ctx.restore();
  };

  y += 16;
  drawDashedLine(y);
  y += 22;

  const drawRow = (
    label: string,
    value: string,
    bold = false,
    color = '#23211E'
  ) => {
    ctx.fillStyle = color;
    ctx.font = `${bold ? '700' : '500'} 11.5px "JetBrains Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.fillText(label, left, y);
    ctx.textAlign = 'right';
    ctx.fillText(value, right, y);
    y += 21;
  };

  drawRow('COMMANDE', `#${order.id}`, true);
  drawRow('DATE', order.createdAtISO);
  drawRow('CLIENT', clientName.slice(0, 24));
  drawRow(
    'RETRAIT / LIVR.',
    order.deliveryMethod === 'pickup' ? 'Retrait Salon' : 'Livraison Douala'
  );

  y += 4;
  drawDashedLine(y);
  y += 22;

  for (const item of order.items) {
    const shortName =
      item.name.length > 22 ? `${item.name.slice(0, 21)}…` : item.name;
    drawRow(
      `${item.quantity}x ${shortName}`,
      formatFCFA(item.unitPriceFCFA * item.quantity)
    );
  }

  y += 4;
  drawDashedLine(y);
  y += 22;

  drawRow('Sous-total', formatFCFA(order.subtotalFCFA), false, '#68635C');
  drawRow(
    'Livraison',
    order.deliveryFeeFCFA === 0 ? 'Gratuit' : formatFCFA(order.deliveryFeeFCFA),
    false,
    '#68635C'
  );
  if (order.redeemedPoints > 0) {
    drawRow(
      `Remise (${order.redeemedPoints} PTS)`,
      `-${formatFCFA(order.discountFCFA)}`,
      false,
      '#14452F'
    );
  }

  y += 6;
  ctx.fillStyle = '#14452F';
  ctx.font = '700 15px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('TOTAL PAYE', left, y);
  ctx.textAlign = 'right';
  ctx.fillText(formatFCFA(order.finalFCFA), right, y);
  y += 24;

  drawRow('Points gagnes', `+${order.earnedPoints} PTS`, true, '#E86A17');
  if (typeof newPointsBalance === 'number') {
    drawRow('Nouveau solde', `${newPointsBalance} PTS`, false, '#14452F');
  }

  // Decorative barcode strip
  y += 10;
  ctx.fillStyle = '#23211E';
  const barcodeW = right - left;
  for (let x = 0; x < barcodeW; x += 4) {
    const barW = ((x * 7 + order.id.charCodeAt(x % order.id.length)) % 3) + 1;
    if (x % 8 !== 0) {
      ctx.fillRect(left + x, y, Math.min(barW, 2.5), 22);
    }
  }

  y += 38;
  ctx.fillStyle = '#68635C';
  ctx.font = '500 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('Merci pour votre confiance · TP Barber', width / 2, y);

  canvas.toBlob((blob) => {
    if (blob) {
      triggerBlobDownload(blob, `TP-Barber-Recu-${order.id}.png`);
    }
  }, 'image/png');
}

/**
 * Generates and downloads a real, standalone PDF 1.4 thermal receipt file (zero dependencies).
 */
export function downloadReceiptPdf(
  order: StoreOrder,
  clientName: string,
  newPointsBalance?: number
): void {
  const pageW = 280; // ~98mm thermal receipt width in PDF points
  const lines: Array<{ text: string; bold?: boolean; size?: number }> = [
    { text: 'TP BARBER - DOUALA', bold: true, size: 13 },
    { text: 'Hotel Denver Plaza, Bonamoussadi', size: 8.5 },
    { text: 'RECU DE PAIEMENT - PAYE', bold: true, size: 9 },
    { text: '----------------------------------------', size: 8.5 },
    { text: `Commande : #${order.id}`, bold: true, size: 9 },
    { text: `Date     : ${order.createdAtISO}`, size: 9 },
    { text: `Client   : ${clientName}`, size: 9 },
    {
      text: `Mode     : ${
        order.deliveryMethod === 'pickup' ? 'Retrait Salon' : 'Livraison Douala'
      }`,
      size: 9,
    },
    { text: '----------------------------------------', size: 8.5 },
    ...order.items.map((item) => {
      const name =
        item.name.length > 21 ? `${item.name.slice(0, 20)}.` : item.name;
      const qtyLabel = `${item.quantity}x ${name}`.padEnd(25, ' ');
      const price = formatFCFA(item.unitPriceFCFA * item.quantity);
      return { text: `${qtyLabel} ${price}`, size: 8.5 };
    }),
    { text: '----------------------------------------', size: 8.5 },
    { text: `Sous-total : ${formatFCFA(order.subtotalFCFA)}`, size: 9 },
    {
      text: `Livraison  : ${
        order.deliveryFeeFCFA === 0
          ? 'Gratuit'
          : formatFCFA(order.deliveryFeeFCFA)
      }`,
      size: 9,
    },
    ...(order.redeemedPoints > 0
      ? [
          {
            text: `Remise PTS : -${formatFCFA(order.discountFCFA)} (${order.redeemedPoints} PTS)`,
            size: 9,
          },
        ]
      : []),
    { text: `TOTAL PAYE : ${formatFCFA(order.finalFCFA)}`, bold: true, size: 11 },
    { text: `Points gagnes : +${order.earnedPoints} PTS`, bold: true, size: 9 },
    ...(typeof newPointsBalance === 'number'
      ? [{ text: `Solde fidelite : ${newPointsBalance} PTS`, size: 9 }]
      : []),
    { text: '----------------------------------------', size: 8.5 },
    { text: 'Merci pour votre visite chez TP Barber!', size: 8.5 },
  ];

  const pageH = Math.max(360, 64 + lines.length * 16);
  let y = pageH - 34;

  const streamOps: string[] = ['BT'];
  for (const line of lines) {
    const font = line.bold ? '/F2' : '/F1';
    const size = line.size ?? 9;
    streamOps.push(`${font} ${size} Tf`);
    streamOps.push(`1 0 0 1 18 ${y} Tm`);
    streamOps.push(`(${escapePdfString(line.text)}) Tj`);
    y -= size + 6;
  }
  streamOps.push('ET');
  const streamContent = streamOps.join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n`,
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  const blob = new Blob([pdf], { type: 'application/pdf' });
  triggerBlobDownload(blob, `TP-Barber-Recu-${order.id}.pdf`);
}
