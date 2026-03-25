import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../cart/CartContext'
import { formatPrice } from '../utils/format'

export default function CartPage() {
  const cart = useCart()
  const navigate = useNavigate()

  function continueShopping() {
    navigate(cart.lastShoppingUrl || '/')
  }

  return (
    <div className="container py-4">
      <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
        <h1 className="m-0">Shopping Cart</h1>
        <div className="d-flex gap-2">
          <button className="btn btn-outline-secondary" onClick={continueShopping}>
            Continue Shopping
          </button>
          <Link className="btn btn-outline-primary" to="/">
            Book List
          </Link>
        </div>
      </div>

      {cart.lines.length === 0 ? (
        <div className="alert alert-info">Your cart is empty.</div>
      ) : (
        <div className="card shadow-sm">
          <div className="table-responsive">
            <table className="table table-hover align-middle m-0">
              <thead className="table-light">
                <tr>
                  <th>Book</th>
                  <th className="text-end">Price</th>
                  <th style={{ width: 160 }} className="text-end">
                    Quantity
                  </th>
                  <th className="text-end">Subtotal</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {cart.lines.map((l) => (
                  <tr key={l.bookID}>
                    <td>{l.title}</td>
                    <td className="text-end">{formatPrice(l.price)}</td>
                    <td className="text-end">
                      <input
                        type="number"
                        className="form-control form-control-sm text-end"
                        min={0}
                        value={l.quantity}
                        onChange={(e) => cart.setQuantity(l.bookID, Number(e.target.value))}
                      />
                    </td>
                    <td className="text-end">{formatPrice(l.price * l.quantity)}</td>
                    <td className="text-end">
                      <button className="btn btn-sm btn-outline-danger" onClick={() => cart.remove(l.bookID)}>
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="table-light">
                <tr>
                  <td colSpan={3} className="text-end fw-semibold">
                    Total
                  </td>
                  <td className="text-end fw-semibold">{formatPrice(cart.total)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
          <div className="card-body d-flex justify-content-end gap-2">
            <button className="btn btn-outline-danger" onClick={cart.clear}>
              Clear Cart
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

