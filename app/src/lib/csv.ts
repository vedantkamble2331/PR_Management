// Dependency-free CSV export. CSVs open directly in Excel / Google Sheets.
// (We avoid a heavy XLSX library to keep the bundle small and the dep tree clean.)

function escapeCell(value: string | number | null | undefined): string {
  const s = value == null ? '' : String(value)
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

export function toCSV(rows: (string | number | null | undefined)[][]): string {
  // Prepend BOM so Excel reads UTF-8 (₹, accents) correctly.
  return '﻿' + rows.map((r) => r.map(escapeCell).join(',')).join('\r\n')
}

export function downloadCSV(filename: string, rows: (string | number | null | undefined)[][]) {
  const blob = new Blob([toCSV(rows)], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
