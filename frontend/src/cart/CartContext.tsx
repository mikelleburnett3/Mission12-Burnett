import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Book } from '../types'

export type CartLine = {
  bookID: number
  title: string
  price: number
  quantity: number
}

export type CartState = {
  lines: CartLine[]
  lastShoppingUrl: string | null
}

type CartContextValue = {
  lines: CartLine[]
  itemCount: number
  total: number
  lastShoppingUrl: string | null
  addBook: (book: Book, shoppingUrl: string) => void
  setQuantity: (bookID: number, quantity: number) => void
  remove: (bookID: number) => void
  clear: () => void
  setLastShoppingUrl: (url: string) => void
}

const STORAGE_KEY = 'mission12_cart_v1'

const CartContext = createContext<CartContextValue | null>(null)

function readInitialState(): CartState {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return { lines: [], lastShoppingUrl: null }
    const parsed = JSON.parse(raw) as CartState
    if (!parsed || !Array.isArray(parsed.lines)) return { lines: [], lastShoppingUrl: null }
    return {
      lines: parsed.lines
        .filter((l) => l && typeof l.bookID === 'number')
        .map((l) => ({
          bookID: Number(l.bookID),
          title: String((l as CartLine).title ?? ''),
          price: Number((l as CartLine).price ?? 0),
          quantity: Math.max(1, Number((l as CartLine).quantity ?? 1)),
        })),
      lastShoppingUrl: parsed.lastShoppingUrl ?? null,
    }
  } catch {
    return { lines: [], lastShoppingUrl: null }
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CartState>(() => readInitialState())

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  const value = useMemo<CartContextValue>(() => {
    const itemCount = state.lines.reduce((sum, l) => sum + l.quantity, 0)
    const total = state.lines.reduce((sum, l) => sum + l.price * l.quantity, 0)

    function setLastShoppingUrl(url: string) {
      setState((s) => ({ ...s, lastShoppingUrl: url }))
    }

    function addBook(book: Book, shoppingUrl: string) {
      setState((s) => {
        const existing = s.lines.find((l) => l.bookID === book.bookID)
        const nextLines = existing
          ? s.lines.map((l) =>
              l.bookID === book.bookID ? { ...l, quantity: l.quantity + 1 } : l
            )
          : [
              ...s.lines,
              { bookID: book.bookID, title: book.title, price: Number(book.price), quantity: 1 },
            ]
        return { lines: nextLines, lastShoppingUrl: shoppingUrl }
      })
    }

    function setQuantity(bookID: number, quantity: number) {
      const q = Math.max(0, Math.floor(quantity))
      setState((s) => ({
        ...s,
        lines:
          q <= 0 ? s.lines.filter((l) => l.bookID !== bookID) : s.lines.map((l) => (l.bookID === bookID ? { ...l, quantity: q } : l)),
      }))
    }

    function remove(bookID: number) {
      setState((s) => ({ ...s, lines: s.lines.filter((l) => l.bookID !== bookID) }))
    }

    function clear() {
      setState((s) => ({ ...s, lines: [] }))
    }

    return {
      lines: state.lines,
      itemCount,
      total,
      lastShoppingUrl: state.lastShoppingUrl,
      addBook,
      setQuantity,
      remove,
      clear,
      setLastShoppingUrl,
    }
  }, [state])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}

