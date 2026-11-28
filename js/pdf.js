// PDF-Blatt (A4 hoch) mit dem gepuzzelten Bild, ohne fremde Bibliothek, damit es offline geht.
// Danach öffnet sich das iPad-Teilen-Menü (Mail, Drucken, Dateien).

const enc = new TextEncoder();
// Text in WinAnsi (Latin-1) für die PDF-Standardschrift Helvetica; Umlaute gehen, alles andere wird zu ?
function latin(s) { return String(s).replace(/[^\x20-\x7E\xA0-\xFF]/g, '?').replace(/([()\\])/g, '\\$1'); }
function bytes(s) { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; }

async function jpeg(img, maxW = 1600) {
  const k = Math.min(1, maxW / img.naturalWidth), c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9));
  return { data: new Uint8Array(await blob.arrayBuffer()), w: c.width, h: c.height };
}

export async function machePdf({ img, titel, zeilen, fuss = '' }) {
  const J = await jpeg(img);
  const PW = 595.28, PH = 841.89, M = 40;
  const iw = PW - 2 * M, ih = iw * J.h / J.w, iy = PH - 150 - ih;
  let text = `BT /F2 34 Tf ${M} ${PH - 95} Td (${latin(titel)}) Tj ET\n`;
  zeilen.forEach((z, i) => { text += `BT /F1 15 Tf ${M} ${(iy - 34 - i * 22).toFixed(2)} Td (${latin(z)}) Tj ET\n`; });
  // Bildnachweis klein unten (Pflicht bei CC BY / CC BY-SA), bei Bedarf zweizeilig
  const fz = []; let l = '';
  for (const w of fuss.split(' ')) { if ((l + ' ' + w).length > 120 && l) { fz.push(l); l = w; } else l = l ? l + ' ' + w : w; }
  if (l) fz.push(l);
  fz.forEach((z, i) => { text += `BT /F1 7 Tf ${M} ${(28 + (fz.length - 1 - i) * 9).toFixed(2)} Td (${latin(z)}) Tj ET\n`; });
  const content = `q ${iw.toFixed(2)} 0 0 ${ih.toFixed(2)} ${M} ${iy.toFixed(2)} cm /Im1 Do Q\n` +
    `0.85 0.78 0.66 RG 1 w ${M} ${(iy - 12).toFixed(2)} m ${PW - M} ${(iy - 12).toFixed(2)} l S\n` + text;

  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> /XObject << /Im1 7 0 R >> >> /Contents 4 0 R >>`,
    `<< /Length ${bytes(content).length} >>\nstream\n${content}endstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    null, // Bild, binär
  ];
  const parts = [], offs = []; let len = 0;
  const push = b => { parts.push(b); len += b.length; };
  push(bytes('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'));
  objs.forEach((o, i) => {
    offs.push(len);
    if (o === null) {
      push(bytes(`${i + 1} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${J.w} /Height ${J.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${J.data.length} >>\nstream\n`));
      push(J.data); push(bytes('\nendstream\nendobj\n'));
    } else push(bytes(`${i + 1} 0 obj\n${o}\nendobj\n`));
  });
  const xref = len;
  let x = `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  offs.forEach(o => { x += String(o).padStart(10, '0') + ' 00000 n \n'; });
  x += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  push(bytes(x));
  return new Blob(parts, { type: 'application/pdf' });
}

export async function teilePdf(blob, dateiname) {
  const file = new File([blob], dateiname, { type: 'application/pdf' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: dateiname }); return 'geteilt'; }
    catch (e) { if (e && e.name === 'AbortError') return 'abgebrochen'; }
  }
  // Rückfall (z. B. am PC): PDF in neuem Tab öffnen
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = dateiname; a.target = '_blank'; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return 'geoeffnet';
}
