// Dependency-free CSV export. CSVs open directly in Excel / Google Sheets.
// (We avoid a heavy XLSX library to keep the bundle small and the dep tree clean.)

function escapeCell(value: string | number | null | undefined): string {
  let s = value == null ? '' : String(value)
  // Excel and Sheets execute a cell that opens with = + - @ (or a leading tab
  // or CR) as a formula. Guest names come from a public, unauthenticated form,
  // so a guest could register as =HYPERLINK(...) and have it run when the admin
  // opens the export. A leading apostrophe makes the cell literal text; it is
  // the standard spreadsheet escape and is not shown by the reader.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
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
