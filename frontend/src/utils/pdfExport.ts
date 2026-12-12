'use client';

import type { UserOptions } from 'jspdf-autotable';

export type PdfOrientation = 'portrait' | 'landscape';

export interface LoadedImage {
  dataUrl: string;
  width: number;
  height: number;
  format: 'PNG' | 'JPEG' | 'WEBP';
}

export interface PdfFilterTag {
  label: string;
  value: string;
}

export interface PdfKpiItem {
  label: string;
  value: string;
  subtext?: string;
  accentColor?: [number, number, number];
}

export interface PdfLegendItem {
  label: string;
  color: [number, number, number];
}

export type PdfCellValue = string | number;

export interface PdfTableSection {
  type: 'table';
  title?: string;
  subtitle?: string;
  head: PdfCellValue[][];
  body: PdfCellValue[][];
  foot?: PdfCellValue[][];
  columnStyles?: UserOptions['columnStyles'];
  fontSize?: number;
  cellPadding?: number;
  emptyMessage?: string;
  pageBreakBefore?: boolean;
}

export interface PdfKpiSection {
  type: 'kpiGrid';
  title?: string;
  items: PdfKpiItem[];
  columns?: number;
  pageBreakBefore?: boolean;
}

export interface PdfImageSection {
  type: 'image';
  title?: string;
  subtitle?: string;
  image: LoadedImage;
  caption?: string;
  maxHeight?: number;
  pageBreakBefore?: boolean;
}

export interface PdfLegendSection {
  type: 'legend';
  title?: string;
  items: PdfLegendItem[];
  pageBreakBefore?: boolean;
}

export interface PdfCalloutSection {
  type: 'callout';
  title?: string;
  lines: string[];
  tone?: 'info' | 'warning' | 'success';
  pageBreakBefore?: boolean;
}

export interface PdfKeyValueSection {
  type: 'keyValueGrid';
  title?: string;
  items: Array<{ label: string; value: string }>;
  columns?: number;
  pageBreakBefore?: boolean;
}

export type PdfReportSection =
  | PdfTableSection
  | PdfKpiSection
  | PdfImageSection
  | PdfLegendSection
  | PdfCalloutSection
  | PdfKeyValueSection;

export interface ExportPdfReportOptions {
  title: string;
  subtitle?: string;
  fileName: string;
  reportId: string;
  orientation?: PdfOrientation;
  planningPeriod?: string;
  filters?: PdfFilterTag[];
  sections: PdfReportSection[];
}

const MARGIN_X = 12;
const RUNNING_HEADER_TOP = 20;
const FOOTER_HEIGHT = 15;

const BRAND_NAVY: [number, number, number] = [15, 23, 42];
const BRAND_BLUE: [number, number, number] = [2, 132, 199];
const BRAND_SLATE: [number, number, number] = [71, 85, 105];
const BRAND_MUTED: [number, number, number] = [100, 116, 139];
const BORDER_LIGHT: [number, number, number] = [203, 213, 225];
const SURFACE_LIGHT: [number, number, number] = [248, 250, 252];

let cachedLogoPromise: Promise<LoadedImage | null> | null = null;

function sanitizeFileName(name: string): string {
  const cleaned = name
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '-')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[-_]+|[-_]+$/g, '');
  return cleaned.toLowerCase().endsWith('.pdf') ? cleaned : `${cleaned || 'sms_report'}.pdf`;
}

function formatGenerationTimestamp(date: Date = new Date()): string {
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function detectImageFormat(dataUrl: string): 'PNG' | 'JPEG' | 'WEBP' {
  if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) {
    return 'JPEG';
  }
  if (dataUrl.startsWith('data:image/webp')) {
    return 'WEBP';
  }
  return 'PNG';
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed converting blob to data URL'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

function measureDataUrlDimensions(
  dataUrl: string,
  maxWidth: number = 1800
): Promise<{ dataUrl: string; width: number; height: number; format: 'PNG' | 'JPEG' | 'WEBP' }> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined' || typeof document === 'undefined') {
      resolve({ dataUrl, width: 1200, height: 675, format: detectImageFormat(dataUrl) });
      return;
    }
    const img = new Image();
    img.onload = () => {
      const origW = img.naturalWidth || img.width || 1200;
      const origH = img.naturalHeight || img.height || 675;
      if (origW > maxWidth) {
        try {
          const scale = maxWidth / origW;
          const targetW = Math.round(origW * scale);
          const targetH = Math.round(origH * scale);
          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, targetW, targetH);
            const resizedUrl = canvas.toDataURL('image/png');
            resolve({ dataUrl: resizedUrl, width: targetW, height: targetH, format: 'PNG' });
            return;
          }
        } catch {
          // Fall back to original dimensions
        }
      }
      resolve({
        dataUrl,
        width: origW,
        height: origH,
        format: detectImageFormat(dataUrl),
      });
    };
    img.onerror = () => resolve({ dataUrl, width: 1200, height: 675, format: detectImageFormat(dataUrl) });
    img.src = dataUrl;
  });
}

/**
 * Loads an image URL (relative or same-origin) into a base64 data URL with natural dimensions.
 * Returns null gracefully if the resource cannot be fetched or decoded.
 */
export async function loadImageResource(url: string): Promise<LoadedImage | null> {
  if (!url || typeof window === 'undefined') return null;

  try {
    const response = await fetch(url, { cache: 'no-cache' });
    if (response.ok) {
      const blob = await response.blob();
      const rawDataUrl = await blobToDataUrl(blob);
      const optimized = await measureDataUrlDimensions(rawDataUrl);
      return optimized;
    }
  } catch {
    // Fall through to Image+Canvas attempt
  }

  try {
    return await new Promise<LoadedImage | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || img.width;
          canvas.height = img.naturalHeight || img.height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(null);
            return;
          }
          ctx.drawImage(img, 0, 0);
          const dataUrl = canvas.toDataURL('image/png');
          resolve({
            dataUrl,
            width: canvas.width,
            height: canvas.height,
            format: 'PNG',
          });
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });
  } catch {
    return null;
  }
}

export async function getSmsGroupLogo(): Promise<LoadedImage | null> {
  if (!cachedLogoPromise) {
    cachedLogoPromise = loadImageResource('/sms-group-logo-vector.png');
  }
  const logo = await cachedLogoPromise;
  if (!logo) {
    cachedLogoPromise = null;
  }
  return logo;
}

/**
 * Captures a rendered DOM node (such as a fallback chart container) as a PNG image.
 */
export async function captureDomElementAsPng(element: HTMLElement | null): Promise<LoadedImage | null> {
  if (!element || typeof window === 'undefined') return null;
  try {
    const { toPng } = await import('html-to-image');
    const rawDataUrl = await toPng(element, {
      backgroundColor: '#ffffff',
      pixelRatio: 2,
      cacheBust: true,
    });
    return await measureDataUrlDimensions(rawDataUrl);
  } catch (err) {
    console.warn('DOM chart capture fallback skipped:', err);
    return null;
  }
}

/**
 * Renders a crisp high-DPI canvas chart when neither a backend PNG nor DOM capture is available.
 */
export function renderCapacityChartToImage(params: {
  title: string;
  months: string[];
  capacityHours: number[];
  plannedHours: number[];
}): LoadedImage | null {
  if (typeof document === 'undefined' || params.months.length === 0) return null;

  const width = 1200;
  const height = 540;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // White background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Border
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, width - 2, height - 2);

  // Title
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(params.title, 40, 42);

  const padLeft = 80;
  const padRight = 40;
  const padTop = 75;
  const padBottom = 100;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(
    ...params.capacityHours,
    ...params.plannedHours,
    100
  ) * 1.15;

  // Horizontal grid lines
  ctx.font = '13px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  for (let i = 0; i <= 4; i++) {
    const val = (maxVal / 4) * i;
    const y = padTop + plotH - (plotH * i) / 4;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padLeft, y);
    ctx.lineTo(padLeft + plotW, y);
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.fillText(Math.round(val).toLocaleString(), padLeft - 10, y + 4);
  }

  const count = params.months.length;
  const groupW = plotW / count;
  const barW = Math.min(34, groupW * 0.34);

  params.months.forEach((m, idx) => {
    const cap = params.capacityHours[idx] || 0;
    const load = params.plannedHours[idx] || 0;
    const util = cap > 0 ? Math.round((load / cap) * 100) : 0;
    const centerX = padLeft + groupW * idx + groupW / 2;

    const capH = (cap / maxVal) * plotH;
    const loadH = (load / maxVal) * plotH;

    // Available capacity bar (light slate)
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(centerX - barW - 2, padTop + plotH - capH, barW, capH);

    // Planned workload bar (blue or amber if > 90%)
    ctx.fillStyle = util > 90 ? '#d97706' : '#0284c7';
    ctx.fillRect(centerX + 2, padTop + plotH - loadH, barW, loadH);

    // Utilization label above bars
    ctx.fillStyle = util > 90 ? '#b45309' : '#0369a1';
    ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    const topY = padTop + plotH - Math.max(capH, loadH) - 8;
    ctx.fillText(`${util}%`, centerX, Math.max(padTop + 12, topY));

    // Month label
    ctx.fillStyle = '#334155';
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillText(m, centerX, padTop + plotH + 24);
  });

  // Legend
  const legendY = height - 32;
  ctx.textAlign = 'left';
  ctx.font = '600 14px system-ui, -apple-system, sans-serif';

  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(padLeft, legendY - 12, 16, 14);
  ctx.fillStyle = '#334155';
  ctx.fillText('Available Capacity (hrs)', padLeft + 24, legendY);

  ctx.fillStyle = '#0284c7';
  ctx.fillRect(padLeft + 230, legendY - 12, 16, 14);
  ctx.fillStyle = '#334155';
  ctx.fillText('Planned Workload (<=90%)', padLeft + 254, legendY);

  ctx.fillStyle = '#d97706';
  ctx.fillRect(padLeft + 475, legendY - 12, 16, 14);
  ctx.fillStyle = '#334155';
  ctx.fillText('High Load Bottleneck (>90%)', padLeft + 499, legendY);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width,
    height,
    format: 'PNG',
  };
}

/**
 * Generates and downloads a professionally formatted, SMS Group branded PDF document.
 */
export async function exportPdfReport(options: ExportPdfReportOptions): Promise<void> {
  const [{ jsPDF }, autoTableModule, logo] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
    getSmsGroupLogo(),
  ]);

  const autoTable = autoTableModule.default || autoTableModule.autoTable;
  const orientation: PdfOrientation = options.orientation || 'portrait';
  const doc = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentWidth = pageWidth - MARGIN_X * 2;
  const maxBodyY = pageHeight - FOOTER_HEIGHT;
  const generatedAt = formatGenerationTimestamp();

  const ensureSpace = (neededHeight: number): void => {
    if (cursorY + neededHeight > maxBodyY) {
      doc.addPage();
      cursorY = RUNNING_HEADER_TOP;
    }
  };

  const drawSectionHeading = (title?: string, subtitle?: string) => {
    if (!title) return;
    ensureSpace(subtitle ? 15 : 10);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...BRAND_NAVY);
    doc.text(title, MARGIN_X, cursorY);

    doc.setDrawColor(...BRAND_BLUE);
    doc.setLineWidth(0.5);
    doc.line(MARGIN_X, cursorY + 1.5, MARGIN_X + 28, cursorY + 1.5);
    cursorY += 5.5;

    if (subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(...BRAND_SLATE);
      const lines = doc.splitTextToSize(subtitle, contentWidth);
      doc.text(lines, MARGIN_X, cursorY);
      cursorY += lines.length * 3.8 + 1.5;
    }
  };

  // =========================================================================
  // PAGE 1 EXECUTIVE HEADER
  // =========================================================================
  doc.setFillColor(...BRAND_NAVY);
  doc.rect(0, 0, pageWidth, 3, 'F');
  doc.setFillColor(...BRAND_BLUE);
  doc.rect(0, 3, pageWidth * 0.35, 1.2, 'F');

  const headerTopY = 9;
  let titleStartX = MARGIN_X;

  if (logo && logo.width > 0 && logo.height > 0) {
    const logoHeight = 8.5;
    const logoWidth = Math.min(48, (logo.width / logo.height) * logoHeight);
    doc.addImage(logo.dataUrl, logo.format, MARGIN_X, headerTopY, logoWidth, logoHeight, undefined, 'MEDIUM');
    titleStartX = MARGIN_X + logoWidth + 6;
  }

  // Right-aligned generation metadata
  const rightMetaX = pageWidth - MARGIN_X;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...BRAND_BLUE);
  doc.text(`REPORT ID: ${options.reportId}`, rightMetaX, headerTopY + 2.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...BRAND_SLATE);
  doc.text(`Generated: ${generatedAt}`, rightMetaX, headerTopY + 6.8, { align: 'right' });

  if (options.planningPeriod) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...BRAND_NAVY);
    doc.text(`Planning Period: ${options.planningPeriod}`, rightMetaX, headerTopY + 11.2, { align: 'right' });
  }

  // Application Name + Report Title
  const maxTitleWidth = Math.max(70, pageWidth - titleStartX - MARGIN_X - 65);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...BRAND_BLUE);
  doc.text('SMS GROUP CAPACITY PLANNING', titleStartX, headerTopY + 2.2);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...BRAND_NAVY);
  const titleLines = doc.splitTextToSize(options.title, maxTitleWidth);
  doc.text(titleLines, titleStartX, headerTopY + 7.5);

  let cursorY = Math.max(
    headerTopY + 13,
    headerTopY + 7.5 + (titleLines.length - 1) * 5.2 + 4
  );

  if (options.subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(...BRAND_SLATE);
    const subLines = doc.splitTextToSize(options.subtitle, contentWidth);
    doc.text(subLines, MARGIN_X, cursorY);
    cursorY += subLines.length * 4 + 1.5;
  }

  // Filter / Selection strip
  if (options.filters && options.filters.length > 0) {
    const filterLine = options.filters.map((f) => `${f.label}: ${f.value}`).join('   |   ');
    const wrappedFilters = doc.splitTextToSize(filterLine, contentWidth - 6);
    const boxHeight = wrappedFilters.length * 4 + 4;

    doc.setFillColor(...SURFACE_LIGHT);
    doc.setDrawColor(...BORDER_LIGHT);
    doc.setLineWidth(0.25);
    doc.roundedRect(MARGIN_X, cursorY, contentWidth, boxHeight, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(...BRAND_SLATE);
    doc.text(wrappedFilters, MARGIN_X + 3, cursorY + 4.4);
    cursorY += boxHeight + 4;
  } else {
    doc.setDrawColor(...BORDER_LIGHT);
    doc.setLineWidth(0.3);
    doc.line(MARGIN_X, cursorY, pageWidth - MARGIN_X, cursorY);
    cursorY += 5;
  }

  // =========================================================================
  // RENDER SECTIONS
  // =========================================================================
  for (const section of options.sections) {
    if (section.pageBreakBefore && cursorY > RUNNING_HEADER_TOP + 5) {
      doc.addPage();
      cursorY = RUNNING_HEADER_TOP;
    }

    if (section.type === 'kpiGrid') {
      drawSectionHeading(section.title);
      const cols = Math.max(1, Math.min(section.columns || section.items.length || 4, 4));
      const gap = 3.5;
      const cardWidth = (contentWidth - gap * (cols - 1)) / cols;
      const cardHeight = 18;

      for (let i = 0; i < section.items.length; i += cols) {
        ensureSpace(cardHeight + 4);
        const rowItems = section.items.slice(i, i + cols);
        rowItems.forEach((item, colIdx) => {
          const x = MARGIN_X + colIdx * (cardWidth + gap);
          const y = cursorY;

          doc.setFillColor(...SURFACE_LIGHT);
          doc.setDrawColor(...BORDER_LIGHT);
          doc.setLineWidth(0.25);
          doc.roundedRect(x, y, cardWidth, cardHeight, 1.5, 1.5, 'FD');

          const accent = item.accentColor || BRAND_BLUE;
          doc.setFillColor(...accent);
          doc.rect(x, y, cardWidth, 1.2, 'F');

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(6.8);
          doc.setTextColor(...BRAND_MUTED);
          doc.text(item.label.toUpperCase(), x + 3, y + 5.2, {
            maxWidth: cardWidth - 6,
          });

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(11.5);
          doc.setTextColor(...BRAND_NAVY);
          doc.text(item.value, x + 3, y + 11.4, {
            maxWidth: cardWidth - 6,
          });

          if (item.subtext) {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(6.8);
            doc.setTextColor(...BRAND_SLATE);
            doc.text(item.subtext, x + 3, y + 15.6, {
              maxWidth: cardWidth - 6,
            });
          }
        });
        cursorY += cardHeight + 4;
      }
      cursorY += 1.5;
    } else if (section.type === 'keyValueGrid') {
      drawSectionHeading(section.title);
      const cols = Math.max(1, Math.min(section.columns || 3, 4));
      const gap = 3;
      const cellW = (contentWidth - gap * (cols - 1)) / cols;
      const rowH = 12;

      for (let i = 0; i < section.items.length; i += cols) {
        ensureSpace(rowH + 3);
        const rowItems = section.items.slice(i, i + cols);
        rowItems.forEach((item, colIdx) => {
          const x = MARGIN_X + colIdx * (cellW + gap);
          const y = cursorY;
          doc.setFillColor(255, 255, 255);
          doc.setDrawColor(...BORDER_LIGHT);
          doc.setLineWidth(0.2);
          doc.roundedRect(x, y, cellW, rowH, 1.2, 1.2, 'FD');

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(6.6);
          doc.setTextColor(...BRAND_MUTED);
          doc.text(item.label.toUpperCase(), x + 2.5, y + 4.3, { maxWidth: cellW - 5 });

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8.5);
          doc.setTextColor(...BRAND_NAVY);
          doc.text(item.value || '—', x + 2.5, y + 9.2, { maxWidth: cellW - 5 });
        });
        cursorY += rowH + 2.5;
      }
      cursorY += 2;
    } else if (section.type === 'image') {
      drawSectionHeading(section.title, section.subtitle);
      const img = section.image;
      if (img && img.dataUrl && img.width > 0 && img.height > 0) {
        const aspect = img.height / img.width;
        const maxH = section.maxHeight || (orientation === 'landscape' ? 118 : 130);
        let drawW = contentWidth;
        let drawH = drawW * aspect;

        if (drawH > maxH) {
          drawH = maxH;
          drawW = drawH / aspect;
        }

        ensureSpace(drawH + (section.caption ? 10 : 5));
        const imgX = MARGIN_X + (contentWidth - drawW) / 2;

        doc.setDrawColor(...BORDER_LIGHT);
        doc.setLineWidth(0.25);
        doc.rect(imgX - 0.5, cursorY - 0.5, drawW + 1, drawH + 1);
        doc.addImage(img.dataUrl, img.format, imgX, cursorY, drawW, drawH, undefined, 'MEDIUM');
        cursorY += drawH + 3.5;

        if (section.caption) {
          doc.setFont('helvetica', 'italic');
          doc.setFontSize(7.5);
          doc.setTextColor(...BRAND_MUTED);
          const capLines = doc.splitTextToSize(section.caption, contentWidth);
          doc.text(capLines, MARGIN_X, cursorY);
          cursorY += capLines.length * 3.5 + 2;
        }
      }
    } else if (section.type === 'legend') {
      drawSectionHeading(section.title);
      ensureSpace(12);
      let x = MARGIN_X;
      let y = cursorY;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);

      for (const item of section.items) {
        const textWidth = doc.getTextWidth(item.label);
        const itemWidth = 5 + textWidth + 7;
        if (x + itemWidth > pageWidth - MARGIN_X) {
          x = MARGIN_X;
          y += 5.5;
          if (y > maxBodyY - 6) {
            doc.addPage();
            y = RUNNING_HEADER_TOP;
          }
        }
        doc.setFillColor(...item.color);
        doc.roundedRect(x, y - 2.8, 3.5, 3.2, 0.5, 0.5, 'F');
        doc.setTextColor(...BRAND_NAVY);
        doc.text(item.label, x + 5, y);
        x += itemWidth;
      }
      cursorY = y + 6;
    } else if (section.type === 'callout') {
      drawSectionHeading(section.title);
      const toneColors: Record<'info' | 'warning' | 'success', { bg: [number, number, number]; border: [number, number, number] }> = {
        info: { bg: [240, 249, 255], border: [2, 132, 199] },
        warning: { bg: [255, 251, 235], border: [217, 119, 6] },
        success: { bg: [236, 253, 245], border: [5, 150, 105] },
      };
      const palette = toneColors[section.tone || 'info'];
      const wrappedLines = section.lines.flatMap((line) =>
        doc.splitTextToSize(`• ${line}`, contentWidth - 8)
      );
      const boxH = Math.max(10, wrappedLines.length * 4 + 5);
      ensureSpace(boxH + 4);

      doc.setFillColor(...palette.bg);
      doc.setDrawColor(...palette.border);
      doc.setLineWidth(0.3);
      doc.roundedRect(MARGIN_X, cursorY, contentWidth, boxH, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...BRAND_NAVY);
      doc.text(wrappedLines, MARGIN_X + 4, cursorY + 5);
      cursorY += boxH + 5;
    } else if (section.type === 'table') {
      drawSectionHeading(section.title, section.subtitle);

      if (section.body.length === 0) {
        ensureSpace(12);
        doc.setFillColor(...SURFACE_LIGHT);
        doc.setDrawColor(...BORDER_LIGHT);
        doc.roundedRect(MARGIN_X, cursorY, contentWidth, 10, 1.2, 1.2, 'FD');
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8.5);
        doc.setTextColor(...BRAND_MUTED);
        doc.text(section.emptyMessage || 'No records available for the current selection.', MARGIN_X + 4, cursorY + 6.5);
        cursorY += 14;
        continue;
      }

      ensureSpace(18);
      autoTable(doc, {
        head: section.head,
        body: section.body,
        foot: section.foot,
        startY: cursorY,
        margin: {
          top: RUNNING_HEADER_TOP,
          bottom: FOOTER_HEIGHT,
          left: MARGIN_X,
          right: MARGIN_X,
        },
        theme: 'grid',
        showHead: 'everyPage',
        showFoot: 'lastPage',
        rowPageBreak: 'avoid',
        styles: {
          font: 'helvetica',
          fontSize: section.fontSize ?? (orientation === 'landscape' ? 7.5 : 8.2),
          cellPadding: section.cellPadding ?? (orientation === 'landscape' ? 1.8 : 2.3),
          textColor: BRAND_NAVY,
          lineColor: BORDER_LIGHT,
          lineWidth: 0.15,
          overflow: 'linebreak',
          valign: 'middle',
        },
        headStyles: {
          fillColor: [15, 53, 84],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          halign: 'left',
          valign: 'middle',
        },
        footStyles: {
          fillColor: [224, 242, 254],
          textColor: BRAND_NAVY,
          fontStyle: 'bold',
          lineColor: BRAND_BLUE,
          lineWidth: 0.25,
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252],
        },
        columnStyles: section.columnStyles,
      });

      const lastTable = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable;
      cursorY = (lastTable?.finalY ?? cursorY) + 7;
    }
  }

  // =========================================================================
  // RUNNING HEADERS (PAGES 2+) & FOOTERS (ALL PAGES)
  // =========================================================================
  const totalPages = doc.getNumberOfPages();
  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    doc.setPage(pageNum);

    if (pageNum > 1) {
      doc.setFillColor(...BRAND_NAVY);
      doc.rect(0, 0, pageWidth, 2, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...BRAND_BLUE);
      doc.text('SMS Group Capacity Planning', MARGIN_X, 9.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...BRAND_SLATE);
      doc.text(options.title, pageWidth - MARGIN_X, 9.5, {
        align: 'right',
        maxWidth: contentWidth * 0.65,
      });

      doc.setDrawColor(...BORDER_LIGHT);
      doc.setLineWidth(0.25);
      doc.line(MARGIN_X, 12.5, pageWidth - MARGIN_X, 12.5);
    }

    // Footer on all pages
    const footerRuleY = pageHeight - 10.5;
    doc.setDrawColor(...BORDER_LIGHT);
    doc.setLineWidth(0.25);
    doc.line(MARGIN_X, footerRuleY, pageWidth - MARGIN_X, footerRuleY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(...BRAND_MUTED);
    doc.text(
      `SMS Group Capacity Planning  •  ${options.reportId}`,
      MARGIN_X,
      pageHeight - 6
    );

    doc.text(
      `Generated ${generatedAt}   |   Page ${pageNum} of ${totalPages}`,
      pageWidth - MARGIN_X,
      pageHeight - 6,
      { align: 'right' }
    );
  }

  doc.save(sanitizeFileName(options.fileName));
}
