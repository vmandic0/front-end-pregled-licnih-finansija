import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { CurrencyProvider } from './context/CurrencyContext'
import ProtectedRoute from './components/ProtectedRoute'
import PremiumRoute from './components/PremiumRoute'
import AdminRoute from './components/AdminRoute'

import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Transakcije from './pages/Transakcije'
import Prenosi from './pages/Prenosi'
import Podesavanja from './pages/Podesavanja'
import Devize from './pages/Devize'
import PromenaLozinke from './pages/PromenaLozinke'
import Kategorije from './pages/Kategorije'
import Limiti from './pages/Limiti'
import Krediti from './pages/Krediti'
import Izvestaji from './pages/Izvestaji'
import GrupnaStednja from './pages/GrupnaStednja'
import Valute from './pages/Valute'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminKorisnici from './pages/admin/AdminKorisnici'
import AdminAnalitika from './pages/admin/AdminAnalitika'
import TermsOfService from './pages/TermsOfService'
import Subskripcije from './pages/Subskripcije'

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <CurrencyProvider>
          <BrowserRouter>
            <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/uslovi-koriscenja" element={<TermsOfService />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/transakcije" element={<Transakcije />} />
              <Route path="/prenosi" element={<Prenosi />} />
              <Route path="/podesavanja" element={<Podesavanja />} />
              <Route path="/devize" element={<Devize />} />
              <Route path="/promena-lozinke" element={<PromenaLozinke />} />
              <Route path="/kategorije" element={<Kategorije />} />
              <Route path="/limiti" element={<Limiti />} />
              <Route path="/valute" element={<Valute />} />
              <Route path="/subskripcije" element={<Subskripcije />} />
              <Route path="/pretplate" element={<Subskripcije />} />

              <Route element={<PremiumRoute />}>
                <Route path="/krediti" element={<Krediti />} />
                <Route path="/izvestaji" element={<Izvestaji />} />
                <Route path="/grupna-stednja" element={<GrupnaStednja />} />
              </Route>

              <Route element={<AdminRoute />}>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/korisnici" element={<AdminKorisnici />} />
                <Route path="/admin/analitika" element={<AdminAnalitika />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/login" />} />
            </Routes>
          </BrowserRouter>
        </CurrencyProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}