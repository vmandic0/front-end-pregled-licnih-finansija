import { Check, X } from 'lucide-react'

// Isti zahtevi kao na backendu (Password::defaults u AppServiceProvider).
const RULES = [
  ['Najmanje 12 znakova', password => [...password].length >= 12],
  ['Jedno veliko slovo', password => /\p{Lu}/u.test(password)],
  ['Jedno malo slovo', password => /\p{Ll}/u.test(password)],
  ['Jedan broj', password => /\p{N}/u.test(password)],
  ['Jedan simbol (npr. ! ? - _ #)', password => /[\p{Z}\p{S}\p{P}]/u.test(password)],
  ['Lozinke se poklapaju', (password, confirmation) => password !== '' && password === confirmation],
]

export const passwordIsValid = (password, confirmation) => RULES.every(([, test]) => test(password, confirmation))

export default function PasswordRules({ password, confirmation }) {
  return (
    <ul className="flex flex-col gap-1" aria-live="polite">
      {RULES.map(([label, test]) => {
        const ok = test(password, confirmation)
        return (
          <li key={label} className={`flex items-center gap-2 text-xs ${ok ? 'text-green-400' : 'text-slate-500'}`}>
            {ok ? <Check size={14} /> : <X size={14} className="text-red-400" />}
            <span>{label}</span>
            <span className="sr-only">{ok ? 'ispunjeno' : 'nije ispunjeno'}</span>
          </li>
        )
      })}
      <li className="text-slate-500 text-xs mt-1">
        Lozinka ne sme biti među procurelim lozinkama. To se proverava pri čuvanju.
      </li>
    </ul>
  )
}
