export function formatMonth(month) {
  const [year, monthNumber] = month.split('-').map(Number)
  const label = new Intl.DateTimeFormat('sr-Latn-RS', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, monthNumber - 1, 1))

  return label.charAt(0).toUpperCase() + label.slice(1)
}

// Lokalni datum (YYYY-MM-DD). toISOString() bi vratio datum po UTC.
export function todayLocal() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
