import { createRoot } from 'react-dom/client'
import '@fontsource-variable/dm-sans'
import '@/app/globals.css'
import './demo/exemplo.css'
import App from '@/demo/App'
import { aplicarTema, temaSalvo } from '@/lib/theme'

aplicarTema(temaSalvo())
createRoot(document.getElementById('raiz')!).render(<App />)
