import api from './axios'

export async function preuzmiPodatke() {
  const res = await api.get('/profil/izvoz', { responseType: 'blob', timeout: 60000 })
  const url = URL.createObjectURL(res.data)
  const link = document.createElement('a')
  link.href = url
  link.download = 'fintrack-podaci.json'
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
