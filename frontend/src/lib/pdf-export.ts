import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';

export interface ExportPdfOptions {
  element: HTMLElement;
  filename: string;
  shareTitle?: string;
  shareText?: string;
  mode?: 'share-or-download' | 'download';
}

/**
 * Renderiza el documento de cotización en ancho fijo de escritorio (816px / Carta)
 * para que el PDF generado desde iPhone/móvil sea idéntico al de PC sin superposiciones.
 */
export async function exportElementToPdf({
  element,
  filename,
  shareTitle,
  shareText,
  mode = 'share-or-download',
}: ExportPdfOptions): Promise<'shared' | 'downloaded'> {
  const DESKTOP_WIDTH_PX = 816;

  const wrapper = document.createElement('div');
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-10000px';
  wrapper.style.top = '0';
  wrapper.style.width = `${DESKTOP_WIDTH_PX}px`;
  wrapper.style.background = '#ffffff';
  wrapper.style.zIndex = '-1';

  const clone = element.cloneNode(true) as HTMLElement;
  clone.style.transform = 'none';
  clone.style.width = `${DESKTOP_WIDTH_PX}px`;
  clone.style.minWidth = `${DESKTOP_WIDTH_PX}px`;
  clone.style.maxWidth = `${DESKTOP_WIDTH_PX}px`;
  clone.style.minHeight = '0';
  clone.style.boxShadow = 'none';
  clone.style.border = 'none';

  wrapper.appendChild(clone);
  document.body.appendChild(wrapper);

  try {
    const canvas = await html2canvas(clone, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      width: DESKTOP_WIDTH_PX,
      windowWidth: DESKTOP_WIDTH_PX,
    });

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'letter',
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 8;
    const usableWidth = pageWidth - margin * 2;
    const usableHeight = pageHeight - margin * 2;

    const imgWidth = usableWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    const imgData = canvas.toDataURL('image/jpeg', 0.95);

    if (imgHeight <= usableHeight) {
      pdf.addImage(imgData, 'JPEG', margin, margin, imgWidth, imgHeight, undefined, 'FAST');
    } else {
      // Escalar proporcionalmente si excede por poco, o paginar si es muy largo
      const ratio = usableHeight / imgHeight;
      if (ratio >= 0.72) {
        const fitWidth = imgWidth * ratio;
        const xOffset = (pageWidth - fitWidth) / 2;
        pdf.addImage(imgData, 'JPEG', xOffset, margin, fitWidth, usableHeight, undefined, 'FAST');
      } else {
        let remaining = imgHeight;
        let position = margin;
        pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight, undefined, 'FAST');
        remaining -= usableHeight;
        while (remaining > 0) {
          position = margin - (imgHeight - remaining);
          pdf.addPage();
          pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight, undefined, 'FAST');
          remaining -= usableHeight;
        }
      }
    }

    if (mode === 'share-or-download' && typeof navigator !== 'undefined' && navigator.share) {
      const blob = pdf.output('blob');
      const file = new File([blob], filename, { type: 'application/pdf' });
      const canShareFiles =
        typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });

      if (canShareFiles) {
        await navigator.share({
          title: shareTitle || filename,
          text: shareText,
          files: [file],
        });
        return 'shared';
      }
    }

    pdf.save(filename);
    return 'downloaded';
  } finally {
    document.body.removeChild(wrapper);
  }
}
