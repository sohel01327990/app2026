import JsBarcode from 'jsbarcode';

export interface BarcodeSVGOptions {
  width?: number;
  height?: number;
  fontSize?: number;
  marginLeft?: number;
  marginRight?: number;
  displayValue?: boolean;
}

/**
 * Generates a scanner-ready ISO/IEC 15417 Code 128 SVG barcode string.
 * Uses pure black bars (#000000) on pure white (#ffffff) with crispEdges
 * and proper quiet zones for reliable reading on thermal printers (203/300 DPI).
 */
export function generateCode128SVG(
  rawValue: string,
  options: BarcodeSVGOptions = {}
): string {
  const value = (rawValue || '').trim() || '000000000000';
  const isPureNumericEven = /^\d+$/.test(value) && value.length % 2 === 0;
  // Code 128C compresses numeric pairs cleanly; non-numeric / odd strings are wider
  const defaultBarWidth = isPureNumericEven
    ? value.length <= 12
      ? 1.45
      : 1.2
    : value.length <= 10
    ? 1.25
    : 1.0;

  try {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    JsBarcode(svg, value, {
      format: 'CODE128',
      lineColor: '#000000',
      background: '#ffffff',
      width: options.width ?? defaultBarWidth,
      height: options.height ?? 26,
      displayValue: options.displayValue ?? true,
      fontSize: options.fontSize ?? 9,
      font: 'monospace',
      fontOptions: 'bold',
      textAlign: 'center',
      textPosition: 'bottom',
      textMargin: 1,
      marginTop: 1,
      marginBottom: 0,
      marginLeft: options.marginLeft ?? 8,
      marginRight: options.marginRight ?? 8,
    });

    svg.setAttribute(
      'style',
      'max-width: 100%; max-height: 100%; width: auto; height: auto; display: block; margin: 0 auto; shape-rendering: crispEdges;'
    );
    return svg.outerHTML;
  } catch (err) {
    console.warn('Code 128 SVG generation failed, retrying fallback:', err);
    try {
      const safeAscii = value.replace(/[^\x20-\x7E]/g, '') || '000000';
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      JsBarcode(svg, safeAscii, {
        format: 'CODE128',
        lineColor: '#000000',
        background: '#ffffff',
        width: 1.2,
        height: 26,
        displayValue: options.displayValue ?? true,
        fontSize: 9,
        margin: 4,
      });
      svg.setAttribute(
        'style',
        'max-width: 100%; max-height: 100%; width: auto; height: auto; display: block; margin: 0 auto; shape-rendering: crispEdges;'
      );
      return svg.outerHTML;
    } catch {
      return `<div style="font-family:monospace;font-size:9px;font-weight:bold;text-align:center;">${value}</div>`;
    }
  }
}
