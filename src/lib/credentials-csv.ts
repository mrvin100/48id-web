import type { CsvImportCredential } from '@/lib/api/provisioning'

/**
 * Quotes a CSV cell, and keeps a spreadsheet from reading it as a formula
 * (a cell that starts with =, +, - or @ gets a leading apostrophe).
 */
function cell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return `"${safe.replace(/"/g, '""')}"`
}

/** The first-sign-in passwords of an import, as a CSV file to hand over. */
export function credentialsToCsv(credentials: CsvImportCredential[]): string {
  const header = ['matricule', 'name', 'email', 'temporaryPassword']
  const rows = credentials.map(c =>
    [c.matricule, c.name, c.email, c.temporaryPassword].map(cell).join(',')
  )
  return [header.join(','), ...rows].join('\r\n') + '\r\n'
}

export function credentialsFileName(date = new Date()): string {
  return `48id-first-passwords-${date.toISOString().slice(0, 10)}.csv`
}

/** Saves the passwords file in the browser; nothing is sent anywhere. */
export function downloadCredentials(credentials: CsvImportCredential[]) {
  const blob = new Blob([credentialsToCsv(credentials)], {
    type: 'text/csv;charset=utf-8',
  })
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = credentialsFileName()
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}
