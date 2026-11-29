import React, { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

interface BarcodeSVGProps {
  value: string;
  width?: number;
  height?: number;
  fontSize?: number;
  marginLeft?: number;
  marginRight?: number;
  className?: string;
}

export const BarcodeSVG: React.FC<BarcodeSVGProps> = ({
  value,
  width,
  height = 32,
  fontSize = 10,
  marginLeft = 8,
  marginRight = 8,
  className = '',
}) => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;

    const code = (value || '').trim() || '000000000000';
    const isPureNumericEven = /^\d+$/.test(code) && code.length % 2 === 0;
    const computedBarWidth = isPureNumericEven
      ? code.length <= 12
        ? 1.5
        : 1.25
      : code.length <= 10
      ? 1.3
      : 1.05;
    const barWidth = width ?? computedBarWidth;

    try {
      JsBarcode(el, code, {
        format: 'CODE128',
        lineColor: '#000000',
        background: '#ffffff',
        width: barWidth,
        height,
        displayValue: true,
        fontSize,
        font: 'monospace',
        fontOptions: 'bold',
        textAlign: 'center',
        textPosition: 'bottom',
        textMargin: 1,
        marginTop: 1,
        marginBottom: 0,
        marginLeft,
        marginRight,
      });
    } catch {
      const safeAscii = code.replace(/[^\x20-\x7E]/g, '') || '000000';
      try {
        JsBarcode(el, safeAscii, {
          format: 'CODE128',
          lineColor: '#000000',
          background: '#ffffff',
          width: width ?? 1.2,
          height,
          displayValue: true,
          fontSize,
          margin: 4,
        });
      } catch (err) {
        console.warn('Barcode SVG render error:', err);
      }
    }
  }, [value, width, height, fontSize, marginLeft, marginRight]);

  return (
    <svg
      ref={svgRef}
      className={`max-w-full max-h-full h-auto block mx-auto ${className}`}
      style={{ shapeRendering: 'crispEdges' }}
    />
  );
};
