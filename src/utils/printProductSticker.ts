import { Product, CompanySettings } from '../types';
import { formatCurrencyAmount, cleanItemName } from './currencyAndWords';
import { generateCode128SVG } from './barcodeGenerator';

function escapeHTML(str: string): string {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function generateStickerSheetHTML(
  product: Product,
  settings: CompanySettings,
  copies: number = 1
): string {
  const priceAmountText = `${settings.currencySymbol}${formatCurrencyAmount(product.regularPrice)}`;
  const unitText = product.unit ? `/${product.unit}` : '';
  const safeCopies = Math.max(1, Math.min(copies, 500));
  const displayName = cleanItemName(product.name);
  const barcodeValue = (product.barcode || product.sku || '').trim() || '000000000000';
  const barcodeSVG = generateCode128SVG(barcodeValue, {
    width: 1.2,
    height: 18,
    fontSize: 8,
    marginLeft: 6,
    marginRight: 6,
    displayValue: true,
  });

  const safeStore = escapeHTML(settings.businessName || 'STORE LABEL');
  const safeName = escapeHTML(displayName);
  const safeSku = escapeHTML(product.sku);
  const safePriceAmount = escapeHTML(priceAmountText);
  const safeUnit = escapeHTML(unitText);
  const safeBarcode = escapeHTML(barcodeValue);
  const storeLen = (settings.businessName || 'STORE LABEL').trim().length;
  const storeFontClass =
    storeLen > 42 ? 'store-name-xs' : storeLen > 24 ? 'store-name-sm' : '';

  let stickerItemsHTML = '';
  for (let i = 0; i < safeCopies; i++) {
    stickerItemsHTML += `
      <div class="sticker-card">
        <div class="store-name ${storeFontClass}">${safeStore}</div>
        <div class="product-name">${safeName}</div>
        <div class="sku-row">SKU: ${safeSku}</div>
        <div class="price-row">${safePriceAmount}${safeUnit ? `<span class="price-unit">${safeUnit}</span>` : ''}</div>
        <div class="barcode-wrap">
          ${barcodeSVG}
        </div>
      </div>
    `;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Print Label 38x25mm - ${safeSku} (${safeCopies} Copies)</title>
  <style>
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    @page {
      size: 38mm 25mm;
      margin: 0mm;
    }

    html, body {
      margin: 0;
      padding: 12px;
      background: #f1f5f9;
      color: #000000;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
    }

    .top-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 16px;
      padding: 12px 18px;
      background: #ffffff;
      border-radius: 12px;
      box-shadow: 0 1px 4px rgba(0,0,0,0.08);
      border: 1px solid #cbd5e1;
    }
    .title-info {
      font-size: 13px;
      font-weight: 800;
      color: #0f172a;
    }
    .sub-info {
      font-size: 11px;
      color: #64748b;
      font-weight: 600;
      margin-top: 2px;
    }
    .btn-group {
      display: flex;
      gap: 8px;
      margin-left: auto;
    }
    .print-btn {
      background: #C49A45;
      color: #ffffff;
      border: none;
      padding: 8px 18px;
      font-weight: bold;
      font-size: 13px;
      border-radius: 8px;
      cursor: pointer;
      box-shadow: 0 1px 2px rgba(0,0,0,0.1);
    }
    .print-btn:hover {
      background: #b58c38;
    }
    .close-btn {
      background: #e2e8f0;
      color: #1e293b;
      border: none;
      padding: 8px 16px;
      font-weight: bold;
      font-size: 13px;
      border-radius: 8px;
      cursor: pointer;
    }
    .close-btn:hover {
      background: #cbd5e1;
    }

    .sticker-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      justify-content: flex-start;
    }

    /* Exact 38mm x 25mm Label Card */
    .sticker-card {
      width: 38mm;
      height: 25mm;
      max-width: 38mm;
      max-height: 25mm;
      padding: 0.7mm 1.3mm 0.6mm 1.3mm;
      background: #ffffff;
      border: 1px dashed #94a3b8;
      border-radius: 3px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
      page-break-inside: avoid;
      break-inside: avoid;
    }

    .store-name {
      font-size: 5.3pt;
      font-weight: 800;
      color: #0f172a;
      text-transform: uppercase;
      letter-spacing: 0.1px;
      border-bottom: 0.4pt solid #cbd5e1;
      padding-bottom: 0.25mm;
      line-height: 1.05;
      word-break: break-word;
      overflow-wrap: break-word;
      flex-shrink: 0;
    }
    .store-name-sm {
      font-size: 4.6pt;
      letter-spacing: 0;
      line-height: 1.04;
    }
    .store-name-xs {
      font-size: 4.1pt;
      letter-spacing: 0;
      line-height: 1.04;
    }

    .product-name {
      font-size: 6.2pt;
      font-weight: 800;
      color: #000000;
      line-height: 1.08;
      margin-top: 0.2mm;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      word-break: break-word;
      max-height: 4.8mm;
      flex-shrink: 0;
    }

    .sku-row {
      font-size: 7.6pt;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #000000;
      font-weight: 900;
      letter-spacing: -0.15px;
      line-height: 1.08;
      margin-top: 0.2mm;
      word-break: break-word;
      flex-shrink: 0;
    }

    .price-row {
      font-size: 9.2pt;
      font-weight: 900;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #000000;
      background: transparent;
      border: none;
      padding: 0;
      line-height: 1.05;
      letter-spacing: -0.15px;
      margin-top: 0.15mm;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .price-unit {
      font-size: 6.6pt;
      font-weight: 700;
      color: #1e293b;
    }

    .barcode-wrap {
      width: 100%;
      height: 7.8mm;
      max-height: 7.8mm;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #ffffff;
      margin-top: 0.15mm;
      overflow: hidden;
      flex-shrink: 0;
    }

    .barcode-wrap svg {
      max-width: 100% !important;
      max-height: 100% !important;
      width: auto !important;
      height: auto !important;
      display: block !important;
      shape-rendering: crispEdges !important;
    }

    @media print {
      @page {
        size: 38mm 25mm;
        margin: 0mm;
      }

      html, body {
        margin: 0 !important;
        padding: 0 !important;
        width: 38mm !important;
        background: #ffffff !important;
      }

      .no-print {
        display: none !important;
      }

      .sticker-grid {
        display: block !important;
        margin: 0 !important;
        padding: 0 !important;
        gap: 0 !important;
      }

      .sticker-card {
        width: 38mm !important;
        height: 25mm !important;
        max-width: 38mm !important;
        max-height: 25mm !important;
        margin: 0 !important;
        border: none !important;
        border-radius: 0 !important;
        box-shadow: none !important;
        overflow: hidden !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
        page-break-after: always !important;
        break-after: page !important;
      }

      .sticker-card:last-child {
        page-break-after: auto !important;
        break-after: auto !important;
      }
    }
  </style>
</head>
<body>
  <div class="no-print top-actions">
    <div>
      <div class="title-info">
        Label Print Ready (38mm &times; 25mm): ${safeName} (${safeCopies} ${safeCopies === 1 ? 'Copy' : 'Copies'})
      </div>
      <div class="sub-info">
        Barcode Format: CODE 128 (${safeBarcode}) &middot; Set printer paper size to 38mm &times; 25mm (Margins: None)
      </div>
    </div>
    <div class="btn-group">
      <button class="print-btn" onclick="window.print()">Print ${safeCopies} Label${safeCopies > 1 ? 's' : ''}</button>
      <button class="close-btn" onclick="window.close()">Close</button>
    </div>
  </div>
  <div class="sticker-grid">
    ${stickerItemsHTML}
  </div>
  <script>
    window.onload = function() {
      setTimeout(function() {
        try { window.print(); } catch(e){}
      }, 350);
    };
  </script>
</body>
</html>`;
}

export function printProductSticker(
  product: Product,
  settings: CompanySettings,
  copies: number = 1
): boolean {
  const html = generateStickerSheetHTML(product, settings, copies);

  // Strategy 1: Open standalone Blob window so @page { size: 38mm 25mm; margin: 0; } is respected
  try {
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    const printWin = window.open(blobUrl, '_blank');

    if (printWin) {
      printWin.focus();
      return true;
    }
  } catch (err) {
    console.warn('Blob window.open blocked:', err);
  }

  // Strategy 2: Hidden iframe print (also isolates @page { size: 38mm 25mm; margin: 0; } from A4 styles)
  try {
    const existing = document.getElementById('sticker-print-iframe');
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
    const iframe = document.createElement('iframe');
    iframe.id = 'sticker-print-iframe';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document || iframe.contentDocument;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(() => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch (e) {
          window.print();
        }
      }, 350);
      return true;
    }
  } catch (err) {
    console.warn('Sticker iframe fallback failed:', err);
  }

  // Final Fallback: window.print() on current page
  try {
    window.print();
    return true;
  } catch (e) {
    console.error('Final print trigger failed:', e);
    return false;
  }
}

export function downloadStickerHTML(
  product: Product,
  settings: CompanySettings,
  copies: number = 1
) {
  const html = generateStickerSheetHTML(product, settings, copies);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Stickers_38x25mm_${product.sku}_${copies}pcs.html`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1000);
}
