import type { AnchorHTMLAttributes } from 'react'

/** next/link trocado por um link de hash: o roteador do exemplo escuta o hashchange. */
export default function Link({ href, children, ...resto }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return <a href={`#${href}`} {...resto}>{children}</a>
}
