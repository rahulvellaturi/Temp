import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

type Cell = string | number;

/** Saves a branded PDF holding one table. Without column names the rows read as "label: value" pairs. */
export function downloadPdf(filename: string, title: string, rows: Cell[][], columns?: string[]) {
  const doc = new jsPDF({ orientation: columns && columns.length > 4 ? 'landscape' : 'portrait' });
  const width = doc.internal.pageSize.getWidth();
  doc.setFillColor(11, 16, 38).rect(0, 0, width, 26, 'F');
  doc.setTextColor(255).setFontSize(18).text('AssureMe', 14, 17);
  doc.setFontSize(11).text(title, width - 14, 17, { align: 'right' });
  doc.setTextColor(100).setFontSize(9).text(`Created ${new Date().toLocaleString()}`, 14, 34);
  autoTable(doc, {
    startY: 38,
    head: columns ? [columns] : undefined,
    body: rows,
    theme: columns ? 'striped' : 'grid',
    headStyles: { fillColor: [79, 70, 229] },
    columnStyles: columns ? undefined : { 0: { fontStyle: 'bold', cellWidth: 55 } },
  });
  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}
