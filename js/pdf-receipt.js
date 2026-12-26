/* ==========================================================================
   Studio Ana Clara — Advanced Luxury PDF Pre-Booking Receipt Generator
   Uses jsPDF (UMD) with bespoke Rose Gold & Burgundy editorial layout
   ========================================================================== */
(function () {
  'use strict';

  const Store = window.StudioStore;

  /**
   * Attempts to convert the brand logo to a circular-cropped JPEG Data URL.
   * Falls back cleanly to null (vector monogram emblem) if running from file://
   * where canvas tainting blocks toDataURL.
   */
  function loadCircularLogoDataUrl(src) {
    return new Promise((resolve) => {
      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          try {
            const size = 240;
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#5C1E2E';
            ctx.fillRect(0, 0, size, size);
            ctx.save();
            ctx.beginPath();
            ctx.arc(size / 2, size / 2, size / 2 - 4, 0, Math.PI * 2);
            ctx.closePath();
            ctx.clip();
            ctx.drawImage(img, 0, 0, size, size);
            ctx.restore();
            resolve(canvas.toDataURL('image/jpeg', 0.92));
          } catch {
            resolve(null);
          }
        };
        img.onerror = () => resolve(null);
        img.src = src;
      } catch {
        resolve(null);
      }
    });
  }

  function formatDateBR(isoDate) {
    if (!isoDate) return '-';
    const parts = String(isoDate).split('-');
    return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : isoDate;
  }

  function formatDateTimeNow() {
    return new Date().toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function drawVectorEmblem(doc, cx, cy, r) {
    // Outer Rose Gold ring
    doc.setFillColor(215, 154, 140);
    doc.circle(cx, cy, r, 'F');
    // Inner Silk Blush circle
    doc.setFillColor(246, 209, 217);
    doc.circle(cx, cy, r - 1.3, 'F');
    // Fine Burgundy inner ring
    doc.setDrawColor(125, 41, 64);
    doc.setLineWidth(0.35);
    doc.circle(cx, cy, r - 2.6, 'S');
    // Monogram AC
    doc.setFont('times', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(92, 30, 46);
    doc.text('AC', cx, cy + 2.5, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.5);
    doc.setTextColor(125, 41, 64);
    doc.text('STUDIO', cx, cy - 5.2, { align: 'center' });
  }

  async function generateBookingReceiptPDF(booking) {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      throw new Error('Biblioteca jsPDF indisponível no momento.');
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const pageW = 210;
    const pageH = 297;
    const margin = 16;
    const contentW = pageW - margin * 2;

    // 1. Luxury Silk Ivory Page Background
    doc.setFillColor(255, 249, 250);
    doc.rect(0, 0, pageW, pageH, 'F');

    // Subtle double editorial frame
    doc.setDrawColor(215, 154, 140);
    doc.setLineWidth(0.6);
    doc.roundedRect(8, 8, pageW - 16, pageH - 16, 4, 4, 'S');
    doc.setDrawColor(238, 206, 212);
    doc.setLineWidth(0.25);
    doc.roundedRect(10.5, 10.5, pageW - 21, pageH - 21, 3, 3, 'S');

    // 2. Burgundy Luxury Header Banner
    doc.setFillColor(92, 30, 46);
    doc.roundedRect(margin, 16, contentW, 44, 4, 4, 'F');

    // Rose Gold accent bar at bottom of header
    doc.setFillColor(215, 154, 140);
    doc.rect(margin, 57.8, contentW, 2.2, 'F');

    // Logo / Emblem
    const logoData = await loadCircularLogoDataUrl('./assets/images/logo.jpg');
    const logoCenterX = margin + 19;
    const logoCenterY = 38;
    if (logoData) {
      doc.setFillColor(215, 154, 140);
      doc.circle(logoCenterX, logoCenterY, 14.5, 'F');
      doc.addImage(logoData, 'JPEG', logoCenterX - 13.5, logoCenterY - 13.5, 27, 27);
    } else {
      drawVectorEmblem(doc, logoCenterX, logoCenterY, 13.8);
    }

    // Header Typography
    doc.setTextColor(255, 249, 250);
    doc.setFont('times', 'bold');
    doc.setFontSize(22);
    doc.text('Studio Ana Clara', margin + 39, 32);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(243, 198, 208);
    doc.text('NAILS  •  LASHES  •  ATENDIMENTO EXCLUSIVO A DOMICILIO', margin + 39, 38.5);

    doc.setFont('times', 'italic');
    doc.setFontSize(10.5);
    doc.setTextColor(235, 192, 180);
    doc.text('Realcando sua beleza no conforto do seu lar', margin + 39, 45.5);

    // Protocol Pill on Right
    const protocol = booking.id || `SAC-${Date.now().toString(36).toUpperCase()}`;
    doc.setFillColor(125, 41, 64);
    doc.roundedRect(pageW - margin - 52, 24, 46, 22, 3, 3, 'F');
    doc.setDrawColor(215, 154, 140);
    doc.setLineWidth(0.35);
    doc.roundedRect(pageW - margin - 52, 24, 46, 22, 3, 3, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(235, 192, 180);
    doc.text('PROTOCOLO', pageW - margin - 29, 31, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(255, 255, 255);
    doc.text(protocol, pageW - margin - 29, 38.5, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(243, 198, 208);
    doc.text(formatDateTimeNow(), pageW - margin - 29, 43.2, { align: 'center' });

    // 3. Document Title & Status Strip
    let y = 71;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(58, 21, 32);
    doc.text('COMPROVANTE DE PRE-AGENDAMENTO', margin, y);

    // Status Pill
    const statusLabels = {
      pendente: 'AGUARDANDO CONFIRMACAO',
      confirmado: 'HORARIO CONFIRMADO',
      concluido: 'ATENDIMENTO CONCLUIDO',
      cancelado: 'CANCELADO'
    };
    const statusText = statusLabels[booking.status] || 'AGUARDANDO CONFIRMACAO';
    const isConfirmed = booking.status === 'confirmado' || booking.status === 'concluido';
    doc.setFillColor(isConfirmed ? 226 : 253, isConfirmed ? 245 : 240, isConfirmed ? 235 : 224);
    doc.roundedRect(pageW - margin - 56, y - 5.5, 56, 7.5, 3.5, 3.5, 'F');
    doc.setFontSize(7);
    doc.setTextColor(isConfirmed ? 31 : 165, isConfirmed ? 122 : 95, isConfirmed ? 76 : 0);
    doc.text(statusText, pageW - margin - 28, y - 0.6, { align: 'center' });

    // 4. Client & Appointment Details Card
    y += 7;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(232, 198, 205);
    doc.setLineWidth(0.35);
    doc.roundedRect(margin, y, contentW, 44, 3.5, 3.5, 'FD');

    const col1X = margin + 7;
    const col2X = margin + contentW / 2 + 4;

    // Vertical divider
    doc.setDrawColor(243, 224, 228);
    doc.line(margin + contentW / 2, y + 6, margin + contentW / 2, y + 38);

    const drawField = (x, fy, label, value) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(148, 109, 119);
      doc.text(label.toUpperCase(), x, fy);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(58, 21, 32);
      const clipped = doc.splitTextToSize(String(value || '-'), contentW / 2 - 14)[0];
      doc.text(clipped, x, fy + 5.2);
    };

    const totalDuration = (booking.services || []).reduce((acc, s) => acc + Number(s.duration || 40), 0);

    drawField(col1X, y + 10, 'Cliente', booking.clientName);
    drawField(col1X, y + 23, 'Bairro / Regiao', booking.neighborhood);
    drawField(col1X, y + 35.5, 'WhatsApp da Cliente', booking.clientPhone || 'Informado no chat');

    drawField(col2X, y + 10, 'Data Solicitada', formatDateBR(booking.date));
    drawField(col2X, y + 23, 'Horario de Preferencia', booking.time || '-');
    drawField(col2X, y + 35.5, 'Duracao Estimada', Store.formatDuration(booking.duration || totalDuration));

    // 5. Services Table
    y += 54;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(92, 30, 46);
    doc.text('SERVICOS SELECIONADOS', margin, y);

    y += 4;
    // Table Header
    doc.setFillColor(248, 232, 236);
    doc.roundedRect(margin, y, contentW, 9, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(92, 30, 46);
    doc.text('SERVICO / COMBO', margin + 5, y + 6);
    doc.text('VALOR', pageW - margin - 5, y + 6, { align: 'right' });

    y += 9;
    const services = booking.services || [];
    services.forEach((svc, idx) => {
      const rowH = 9.5;
      if (idx % 2 === 1) {
        doc.setFillColor(253, 246, 248);
        doc.rect(margin, y, contentW, rowH, 'F');
      } else {
        doc.setFillColor(255, 255, 255);
        doc.rect(margin, y, contentW, rowH, 'F');
      }
      doc.setDrawColor(242, 224, 228);
      doc.setLineWidth(0.2);
      doc.line(margin, y + rowH, margin + contentW, y + rowH);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(58, 21, 32);
      doc.text(`•  ${svc.name}`, margin + 5, y + 6.2);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(142, 45, 72);
      doc.text(Store.formatCurrency(svc.price), pageW - margin - 5, y + 6.2, { align: 'right' });
      y += rowH;
    });

    // 6. Totals Summary Box
    y += 6;
    const boxW = 86;
    const boxX = pageW - margin - boxW;
    const hasDiscount = Number(booking.discount || 0) > 0;
    const boxH = hasDiscount ? 31 : 23;

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(215, 154, 140);
    doc.setLineWidth(0.4);
    doc.roundedRect(boxX, y, boxW, boxH, 3, 3, 'FD');

    let ty = y + 7;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(112, 73, 84);
    doc.text('Subtotal:', boxX + 5, ty);
    doc.text(Store.formatCurrency(booking.subtotal || booking.total), boxX + boxW - 5, ty, { align: 'right' });

    if (hasDiscount) {
      ty += 6.5;
      doc.setTextColor(31, 122, 76);
      doc.text(`Cupom (${booking.coupon || 'DESC'}):`, boxX + 5, ty);
      doc.text(`- ${Store.formatCurrency(booking.discount)}`, boxX + boxW - 5, ty, { align: 'right' });
    }

    // Highlighted Total Bar
    const barY = y + boxH - 10;
    doc.setFillColor(92, 30, 46);
    doc.roundedRect(boxX, barY, boxW, 10, 2.5, 2.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(255, 255, 255);
    doc.text('TOTAL ESTIMADO', boxX + 5, barY + 6.6);
    doc.setFontSize(11);
    doc.setTextColor(246, 209, 217);
    doc.text(Store.formatCurrency(booking.total), boxX + boxW - 5, barY + 6.7, { align: 'right' });

    // Observations on the left side of Totals Box (if any)
    if (booking.notes) {
      const noteW = contentW - boxW - 8;
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(232, 198, 205);
      doc.setLineWidth(0.3);
      doc.roundedRect(margin, y, noteW, boxH, 3, 3, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(142, 45, 72);
      doc.text('OBSERVACOES DA CLIENTE', margin + 5, y + 7);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(80, 50, 58);
      const noteLines = doc.splitTextToSize(booking.notes, noteW - 10).slice(0, 3);
      doc.text(noteLines, margin + 5, y + 13);
    }

    // 7. Next Steps & Care Card
    y += boxH + 10;
    if (y < 236) {
      doc.setFillColor(251, 236, 239);
      doc.setDrawColor(225, 185, 194);
      doc.setLineWidth(0.35);
      doc.roundedRect(margin, y, contentW, 38, 3.5, 3.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(92, 30, 46);
      doc.text('PROXIMOS PASSOS & INFORMACOES IMPORTANTES', margin + 6, y + 8.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.3);
      doc.setTextColor(78, 42, 52);
      const tips = [
        '1. Confirmacao: Este documento e um pre-agendamento. Aguarde o retorno da Ana Clara no WhatsApp para confirmacao definitiva do horario.',
        '2. Pagamento: Realizado somente ao final do atendimento a domicilio (Pix, dinheiro ou cartao).',
        '3. Reagendamento: Caso precise ajustar o horario, avise com antecedencia pelo WhatsApp (11) 97503-1898.'
      ];
      let tipY = y + 15;
      tips.forEach((tip) => {
        const wrapped = doc.splitTextToSize(tip, contentW - 12);
        doc.text(wrapped, margin + 6, tipY);
        tipY += wrapped.length * 4.2 + 2;
      });
    }

    // 8. Luxury Footer
    const footerY = pageH - 22;
    doc.setDrawColor(215, 154, 140);
    doc.setLineWidth(0.4);
    doc.line(margin, footerY - 6, pageW - margin, footerY - 6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(92, 30, 46);
    doc.text('Studio Ana Clara  •  WhatsApp: (11) 97503-1898  •  Instagram: @studioda.anaclara', pageW / 2, footerY, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(148, 109, 119);
    doc.text(`Documento gerado digitalmente pela plataforma Studio Ana Clara  |  Protocolo ${protocol}`, pageW / 2, footerY + 5, { align: 'center' });

    const safeName = String(booking.clientName || 'cliente')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase();

    const filename = `Comprovante-Studio-Ana-Clara-${safeName || protocol}.pdf`;
    doc.save(filename);
    return filename;
  }

  window.StudioPDF = {
    generateBookingReceiptPDF
  };
})();
