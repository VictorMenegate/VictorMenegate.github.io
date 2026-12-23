import { useMemo, useSyncExternalStore } from 'react'

const ouvir = (f: () => void) => { window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }
const ler = () => window.location.hash.slice(1) || '/dashboard'

export const useEndereco = () => useSyncExternalStore(ouvir, ler)
export const usePathname = () => useEndereco().split('?')[0]
export function useSearchParams() {
  const busca = useEndereco().split('?')[1] ?? ''
  return useMemo(() => new URLSearchParams(busca), [busca])
}
export function useRouter() {
  return { push: (h: string) => { window.location.hash = h }, replace: (h: string) => window.location.replace(`#${h}`), refresh: () => {} }
}
