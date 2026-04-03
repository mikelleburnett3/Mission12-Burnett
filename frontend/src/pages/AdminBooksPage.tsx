import { useEffect, useState } from 'react'
import type { Book } from '../types'
import { formatPrice } from '../utils/format'

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? ''

const EMPTY_BOOK: Omit<Book, 'bookID'> = {
  title: '',
  author: '',
  publisher: '',
  isbn: '',
  classification: '',
  category: '',
  pageCount: 0,
  price: 0,
}

export default function AdminBooksPage() {
  const [books, setBooks] = useState<Book[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  // The book currently being edited (null = none)
  const [editingBook, setEditingBook] = useState<Book | null>(null)

  // Form state for the Add New Book form
  const [newBook, setNewBook] = useState<Omit<Book, 'bookID'>>(EMPTY_BOOK)
  const [showAddForm, setShowAddForm] = useState(false)

  // ── helpers ──────────────────────────────────────────────────────────
  function flash(msg: string) {
    setSuccessMsg(msg)
    setTimeout(() => setSuccessMsg(null), 3000)
  }

  async function loadBooks() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${API_BASE}/api/books?pageSize=100`)
      if (!res.ok) throw new Error(`Failed to load books (${res.status})`)
      const data = await res.json()
      setBooks(data.items ?? [])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBooks()
  }, [])

  // ── delete ────────────────────────────────────────────────────────────
  async function handleDelete(book: Book) {
    if (!window.confirm(`Delete "${book.title}"? This cannot be undone.`)) return
    try {
      const res = await fetch(`${API_BASE}/api/books/${book.bookID}`, { method: 'DELETE' })
      if (!res.ok) throw new Error(`Delete failed (${res.status})`)
      setBooks((prev) => prev.filter((b) => b.bookID !== book.bookID))
      flash(`"${book.title}" deleted.`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Delete failed')
    }
  }

  // ── update ────────────────────────────────────────────────────────────
  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault()
    if (!editingBook) return
    try {
      const res = await fetch(`${API_BASE}/api/books/${editingBook.bookID}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingBook),
      })
      if (!res.ok) throw new Error(`Update failed (${res.status})`)
      setBooks((prev) => prev.map((b) => (b.bookID === editingBook.bookID ? editingBook : b)))
      setEditingBook(null)
      flash(`"${editingBook.title}" updated.`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Update failed')
    }
  }

  // ── create ────────────────────────────────────────────────────────────
  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    try {
      const res = await fetch(`${API_BASE}/api/books`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newBook, bookID: 0 }),
      })
      if (!res.ok) throw new Error(`Create failed (${res.status})`)
      const created: Book = await res.json()
      setBooks((prev) => [...prev, created])
      setNewBook(EMPTY_BOOK)
      setShowAddForm(false)
      flash(`"${created.title}" added.`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Create failed')
    }
  }

  // ── field helpers ─────────────────────────────────────────────────────
  function editField<K extends keyof Book>(key: K, value: Book[K]) {
    setEditingBook((prev) => (prev ? { ...prev, [key]: value } : prev))
  }

  function newField<K extends keyof Omit<Book, 'bookID'>>(key: K, value: Omit<Book, 'bookID'>[K]) {
    setNewBook((prev) => ({ ...prev, [key]: value }))
  }

  // ── render ────────────────────────────────────────────────────────────
  return (
    <div className="container py-4">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h1 className="mb-0">Admin — Manage Books</h1>
        <button
          className="btn btn-success"
          onClick={() => {
            setShowAddForm((v) => !v)
            setEditingBook(null)
          }}
        >
          {showAddForm ? 'Cancel' : '+ Add New Book'}
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="alert alert-danger alert-dismissible" role="alert">
          {error}
          <button type="button" className="btn-close" onClick={() => setError(null)} />
        </div>
      )}
      {successMsg && (
        <div className="alert alert-success" role="alert">
          {successMsg}
        </div>
      )}

      {/* Add New Book Form */}
      {showAddForm && (
        <div className="card shadow-sm mb-4">
          <div className="card-header fw-semibold">New Book</div>
          <div className="card-body">
            <form onSubmit={handleCreate}>
              <BookFields
                values={newBook}
                onChange={(k, v) => newField(k as keyof Omit<Book, 'bookID'>, v as never)}
              />
              <div className="d-flex gap-2 mt-3">
                <button type="submit" className="btn btn-primary">
                  Save
                </button>
                <button type="button" className="btn btn-outline-secondary" onClick={() => setShowAddForm(false)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Books Table */}
      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border" role="status" />
        </div>
      ) : (
        <div className="card shadow-sm">
          <div className="card-body p-0">
            <div className="table-responsive">
              <table className="table table-striped table-hover align-middle mb-0">
                <thead className="table-dark">
                  <tr>
                    <th>Title</th>
                    <th>Author</th>
                    <th className="d-none d-lg-table-cell">Publisher</th>
                    <th className="d-none d-xl-table-cell">ISBN</th>
                    <th>Category</th>
                    <th className="text-end d-none d-md-table-cell">Pages</th>
                    <th className="text-end">Price</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {books.length === 0 && (
                    <tr>
                      <td colSpan={8} className="text-center text-muted py-4">
                        No books found.
                      </td>
                    </tr>
                  )}
                  {books.map((book) =>
                    editingBook?.bookID === book.bookID ? (
                      // ── inline edit row ──
                      <tr key={book.bookID} className="table-warning">
                        <td colSpan={8} className="p-3">
                          <form onSubmit={handleUpdate}>
                            <BookFields
                              values={editingBook}
                              onChange={(k, v) => editField(k as keyof Book, v as never)}
                            />
                            <div className="d-flex gap-2 mt-3">
                              <button type="submit" className="btn btn-sm btn-primary">
                                Save
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-secondary"
                                onClick={() => setEditingBook(null)}
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        </td>
                      </tr>
                    ) : (
                      // ── normal row ──
                      <tr key={book.bookID}>
                        <td className="fw-semibold">{book.title}</td>
                        <td>{book.author}</td>
                        <td className="d-none d-lg-table-cell">{book.publisher}</td>
                        <td className="d-none d-xl-table-cell">{book.isbn}</td>
                        <td>{book.category}</td>
                        <td className="text-end d-none d-md-table-cell">{book.pageCount}</td>
                        <td className="text-end">{formatPrice(book.price)}</td>
                        <td className="text-end">
                          <div className="d-flex gap-1 justify-content-end">
                            <button
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => {
                                setEditingBook(book)
                                setShowAddForm(false)
                              }}
                            >
                              Edit
                            </button>
                            <button
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => handleDelete(book)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Shared form fields component ────────────────────────────────────────
type FieldValues = Omit<Book, 'bookID'>

function BookFields({
  values,
  onChange,
}: {
  values: FieldValues
  onChange: (key: string, value: string | number) => void
}) {
  return (
    <div className="row g-3">
      <div className="col-12 col-md-6">
        <label className="form-label">Title *</label>
        <input
          className="form-control"
          required
          value={values.title}
          onChange={(e) => onChange('title', e.target.value)}
        />
      </div>
      <div className="col-12 col-md-6">
        <label className="form-label">Author *</label>
        <input
          className="form-control"
          required
          value={values.author}
          onChange={(e) => onChange('author', e.target.value)}
        />
      </div>
      <div className="col-12 col-md-6">
        <label className="form-label">Publisher *</label>
        <input
          className="form-control"
          required
          value={values.publisher}
          onChange={(e) => onChange('publisher', e.target.value)}
        />
      </div>
      <div className="col-12 col-md-6">
        <label className="form-label">ISBN *</label>
        <input
          className="form-control"
          required
          value={values.isbn}
          onChange={(e) => onChange('isbn', e.target.value)}
        />
      </div>
      <div className="col-12 col-md-4">
        <label className="form-label">Classification *</label>
        <input
          className="form-control"
          required
          value={values.classification}
          onChange={(e) => onChange('classification', e.target.value)}
        />
      </div>
      <div className="col-12 col-md-4">
        <label className="form-label">Category *</label>
        <input
          className="form-control"
          required
          value={values.category}
          onChange={(e) => onChange('category', e.target.value)}
        />
      </div>
      <div className="col-6 col-md-2">
        <label className="form-label">Pages *</label>
        <input
          type="number"
          className="form-control"
          required
          min={1}
          value={values.pageCount}
          onChange={(e) => onChange('pageCount', Number(e.target.value))}
        />
      </div>
      <div className="col-6 col-md-2">
        <label className="form-label">Price *</label>
        <input
          type="number"
          className="form-control"
          required
          min={0}
          step={0.01}
          value={values.price}
          onChange={(e) => onChange('price', Number(e.target.value))}
        />
      </div>
    </div>
  )
}
