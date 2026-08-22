import { useEffect, useState } from 'react'

/**
 * Relógio que avança sozinho. É o que faz "dias restantes" diminuir e a
 * campanha vencida virar encerrada sem ninguém recarregar a página.
 */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => window.clearInterval(id)
  }, [intervalMs])
  return now
}
