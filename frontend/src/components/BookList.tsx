import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { Toast } from 'bootstrap'
import type { Book } from '../types'
import { useCart } from '../cart/CartContext'
import { formatPrice } from '../utils/format'

type PagedBooksResponse = {
  totalCount: number
  pageNumber: number
  pageSize: number
  items: Book[]
}

export default function BookList() {
  const cart = useCart()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()

  const [books, setBooks] = useState<Book[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [categories, setCategories] = useState<string[]>([])

  const pageNumber = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)
  const pageSize = Math.max(1, Number(searchParams.get('pageSize') ?? '5') || 5)
  const sortDirection = (searchParams.get('sort') ?? 'asc') === 'desc' ? 'desc' : 'asc'
  const category = (searchParams.get('category') ?? '').trim()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const toastRef = useRef<HTMLDivElement | null>(null)

  const totalPages = useMemo(() => {
    if (totalCount <= 0) return 1
    return Math.max(1, Math.ceil(totalCount / pageSize))
  }, [totalCount, pageSize])

  function updateParams(patch: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(patch)) {
      if (value === null || value === '') next.delete(key)
      else next.set(key, value)
    }
    setSearchParams(next)
  }

  function setPage(nextPage: number) {
    updateParams({
      page: String(Math.min(Math.max(1, nextPage), totalPages)),
    })
  }

  useEffect(() => {
    let cancelled = false
    async function loadCategories() {
      try {
        const res = await fetch('/api/books/categories')
        if (!res.ok) return
        const data = (await res.json()) as string[]
        if (!cancelled) setCategories(Array.isArray(data) ? data : [])
      } catch {
        // ignore; filter will still work if user types category in URL
      }
    }
    loadCategories()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const qs = new URLSearchParams({
          pageNumber: String(pageNumber),
          pageSize: String(pageSize),
          sortDirection,
        })
        if (category) qs.set('category', category)
        const res = await fetch(`/api/books?${qs.toString()}`)
        if (!res.ok) {
          const text = await res.text().catch(() => '')
          throw new Error(text || `Request failed: ${res.status}`)
        }

        const data = (await res.json()) as PagedBooksResponse
        if (cancelled) return

        setBooks(data.items ?? [])
        setTotalCount(data.totalCount ?? 0)
      } catch (e) {
        if (cancelled) return
        setError(e instanceof Error ? e.message : 'Failed to load books')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [pageNumber, pageSize, sortDirection, category])

  useEffect(() => {
    // If total pages shrinks (e.g., page size changes), clamp current page.
    if (pageNumber > totalPages) setPage(1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageNumber, totalPages])

  function toggleSortTitle() {
    updateParams({
      sort: sortDirection === 'asc' ? 'desc' : 'asc',
      page: '1',
    })
  }

  function onChangePageSize(next: number) {
    updateParams({
      pageSize: String(next),
      page: '1',
    })
  }

  function onChangeCategory(next: string) {
    const trimmed = next.trim()
    updateParams({
      category: trimmed ? trimmed : null,
      page: '1',
    })
  }

  function onAddToCart(book: Book) {
    const shoppingUrl = `${location.pathname}${location.search}`
    cart.addBook(book, shoppingUrl)

    const el = toastRef.current
    if (el) {
      Toast.getOrCreateInstance(el).show()
    }
  }

  return (
    <>
      {/* Toast (Bootstrap feature #1) */}
      <div className="toast-container position-fixed top-0 end-0 p-3" style={{ zIndex: 1080 }}>
        <div
          ref={toastRef}
          className="toast align-items-center text-bg-success border-0"
          role="status"
          aria-live="polite"
          aria-atomic="true"
          data-bs-delay="1500"
        >
          <div className="d-flex">
            <div className="toast-body">Added to cart.</div>
            <button type="button" className="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close" />
          </div>
        </div>
      </div>

      {/* Offcanvas cart (Bootstrap feature #2) */}
      <div
        className="offcanvas offcanvas-end"
        tabIndex={-1}
        id="cartOffcanvas"
        aria-labelledby="cartOffcanvasLabel"
      >
        <div className="offcanvas-header">
          <h5 className="offcanvas-title" id="cartOffcanvasLabel">
            Cart ({cart.itemCount})
          </h5>
          <button type="button" className="btn-close" data-bs-dismiss="offcanvas" aria-label="Close" />
        </div>
        <div className="offcanvas-body d-flex flex-column gap-3">
          {cart.lines.length === 0 ? (
            <div className="text-muted">Your cart is empty.</div>
          ) : (
            <div className="list-group">
              {cart.lines.map((l) => (
                <div key={l.bookID} className="list-group-item d-flex justify-content-between align-items-start gap-3">
                  <div className="me-auto">
                    <div className="fw-semibold">{l.title}</div>
                    <div className="text-muted small">
                      {l.quantity} × {formatPrice(l.price)}
                    </div>
                  </div>
                  <div className="fw-semibold">{formatPrice(l.price * l.quantity)}</div>
                </div>
              ))}
            </div>
          )}

          <div className="d-flex justify-content-between align-items-center border-top pt-3">
            <div className="fw-semibold">Total</div>
            <div className="fw-semibold">{formatPrice(cart.total)}</div>
          </div>

          <div className="d-grid gap-2 mt-auto">
            <Link className="btn btn-primary" to="/cart">
              View Cart
            </Link>
            <button className="btn btn-outline-danger" onClick={cart.clear} disabled={cart.lines.length === 0}>
              Clear Cart
            </button>
          </div>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-12 col-lg-3">
          <div className="card shadow-sm">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <div className="fw-semibold">Filters</div>
                {category ? (
                  <button className="btn btn-sm btn-outline-secondary" onClick={() => onChangeCategory('')}>
                    Clear
                  </button>
                ) : null}
              </div>

              <label htmlFor="category" className="form-label">
                Category
              </label>
              <select
                id="category"
                className="form-select"
                value={category}
                onChange={(e) => onChangeCategory(e.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <hr />

              <div className="fw-semibold mb-2">Cart Summary</div>
              <div className="d-flex justify-content-between">
                <div className="text-muted">Items</div>
                <div className="fw-semibold">{cart.itemCount}</div>
              </div>
              <div className="d-flex justify-content-between">
                <div className="text-muted">Total</div>
                <div className="fw-semibold">{formatPrice(cart.total)}</div>
              </div>

              <div className="d-grid gap-2 mt-3">
                <button
                  className="btn btn-outline-primary"
                  type="button"
                  data-bs-toggle="offcanvas"
                  data-bs-target="#cartOffcanvas"
                  aria-controls="cartOffcanvas"
                >
                  Open Cart
                </button>
                <Link className="btn btn-primary" to="/cart">
                  Go to Cart
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-9">
          <div className="card shadow-sm">
            <div className="card-body">
              <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
                <div className="d-flex align-items-center gap-2">
                  <button className="btn btn-primary btn-sm" onClick={toggleSortTitle}>
                    Sort by Title ({sortDirection.toUpperCase()})
                  </button>
                </div>

                <div className="d-flex align-items-center gap-2">
                  <label htmlFor="pageSize" className="form-label mb-0">
                    Results per page
                  </label>
                  <select
                    id="pageSize"
                    className="form-select form-select-sm"
                    value={pageSize}
                    onChange={(e) => onChangePageSize(Number(e.target.value))}
                    style={{ width: 140 }}
                  >
                    {[5, 10, 20, 50].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <hr />

              {error ? <div className="alert alert-danger">{error}</div> : null}

              <div className="table-responsive">
                <table className="table table-striped table-hover align-middle">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Author</th>
                      <th className="d-none d-xl-table-cell">Publisher</th>
                      <th className="d-none d-xxl-table-cell">ISBN</th>
                      <th className="d-none d-xl-table-cell">Classification</th>
                      <th>Category</th>
                      <th className="text-end d-none d-md-table-cell">Pages</th>
                      <th className="text-end">Price</th>
                      <th className="text-end"> </th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan={9} className="text-center">
                          <div className="spinner-border spinner-border-sm me-2" role="status" />
                          Loading...
                        </td>
                      </tr>
                    ) : books.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="text-center">
                          No books found.
                        </td>
                      </tr>
                    ) : (
                      books.map((b) => (
                        <tr key={b.bookID}>
                          <td className="fw-semibold">{b.title}</td>
                          <td>{b.author}</td>
                          <td className="d-none d-xl-table-cell">{b.publisher}</td>
                          <td className="d-none d-xxl-table-cell">{b.isbn}</td>
                          <td className="d-none d-xl-table-cell">{b.classification}</td>
                          <td>{b.category}</td>
                          <td className="text-end d-none d-md-table-cell">{b.pageCount}</td>
                          <td className="text-end">{formatPrice(b.price)}</td>
                          <td className="text-end">
                            <button className="btn btn-sm btn-success" onClick={() => onAddToCart(b)}>
                              Add to cart
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                <div className="text-muted small">
                  {totalCount === 0 ? (
                    <>0 results</>
                  ) : (
                    <>
                      Showing {Math.min((pageNumber - 1) * pageSize + 1, totalCount)}-
                      {Math.min(pageNumber * pageSize, totalCount)} of {totalCount} books
                    </>
                  )}
                </div>

                <div className="d-flex align-items-center gap-2">
                  <button
                    className="btn btn-outline-secondary btn-sm"
                    disabled={pageNumber <= 1 || loading}
                    onClick={() => setPage(pageNumber - 1)}
                  >
                    Previous
                  </button>
                  <span className="text-muted small">
                    Page {pageNumber} of {totalPages}
                  </span>
                  <button
                    className="btn btn-outline-secondary btn-sm"
                    disabled={pageNumber >= totalPages || loading}
                    onClick={() => setPage(pageNumber + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

