'use client';

// Downloads rows as a CSV file that opens in Excel (semicolons, BOM).
export function CsvButton({ filename, header, rows }) {
  function download() {
    const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const text = '﻿' + [header, ...rows].map((r) => r.map(cell).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: filename });
    a.click();
    URL.revokeObjectURL(url);
  }
  return <button type="button" className="button quiet" onClick={download} disabled={!rows.length}>Unduh CSV</button>;
}
