import { useEffect, useRef } from 'react'
import { aoMudar } from './banco'

/** Recarrega a tela aberta, sem esqueleto, quando algo de fora grava no banco. */
export function useAoMudar(f: () => void) {
  const atual = useRef(f)
  atual.current = f
  useEffect(() => aoMudar(() => atual.current()), [])
}
