import { useEffect, useState } from 'react'
import apiClient from '../api/client'
import { getFallbackByCategory, getImageSrc, formatPrice } from '../utils/imageUtils'
import SimpleBarChart from '../components/SimpleBarChart'

const initialForm = {
  name: '',
  description: '',
  price: '',
  category: 'Electronics',
  stock: 0,
  image: '',
  rating: 0,
  numReviews: 0,
  tags: '',
}

const AdminDashboard = () => {
  const [stats, setStats] = useState({})
  const [products, setProducts] = useState([])
  const [users, setUsers] = useState([])
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState('')
  const [form, setForm] = useState(initialForm)
  const [error, setError] = useState('')

  const fetchAll = async () => {
    try {
      const [statsRes, productsRes, usersRes, ordersRes] = await Promise.all([
        apiClient.get('/api/analytics/dashboard'),
        apiClient.get('/api/products'),
        apiClient.get('/api/users'),
        apiClient.get('/api/orders'),
      ])
      setStats(statsRes.data)
      setProducts(productsRes.data)
      setUsers(usersRes.data || [])
      setOrders(ordersRes.data || [])
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to load admin dashboard')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAll()
  }, [])

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const startEdit = (product) => {
    setEditingId(product._id)
    setForm({
      name: product.name || '',
      description: product.description || '',
      price: product.price ?? '',
      category: product.category || 'Electronics',
      stock: product.stock ?? 0,
      image: product.image || '',
      rating: product.rating ?? 0,
      numReviews: product.numReviews ?? 0,
      tags: (product.tags || []).join(', '),
    })
  }

  const resetForm = () => {
    setEditingId('')
    setForm(initialForm)
  }

  const saveProduct = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')

    const payload = {
      ...form,
      price: Number(form.price),
      stock: Number(form.stock),
      rating: Number(form.rating),
      numReviews: Number(form.numReviews),
      tags: form.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
    }

    try {
      if (editingId) {
        await apiClient.put(`/api/products/${editingId}`, payload)
      } else {
        await apiClient.post('/api/products', payload)
      }
      resetForm()
      await fetchAll()
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to save product')
    } finally {
      setSaving(false)
    }
  }

  const deleteProduct = async (id) => {
    if (!window.confirm('Delete this product?')) return

    try {
      await apiClient.delete(`/api/products/${id}`)
      await fetchAll()
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to delete product')
    }
  }

  const updateOrderStatus = async (orderId, status) => {
    try {
      await apiClient.put(`/api/orders/${orderId}/status`, { status })
      await fetchAll()
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to update order status')
    }
  }

  const updatePaymentStatus = async (orderId, paymentStatus) => {
    try {
      await apiClient.put(`/api/orders/${orderId}/payment`, { paymentStatus })
      await fetchAll()
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to update payment status')
    }
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading dashboard...</div>

  const categoryCounts = ['Electronics', 'Fashion', 'Home', 'Sports', 'Books'].map((category) => ({
    label: category,
    value: products.filter((p) => p.category === category).length,
  }))

  const orderStatusCounts = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map((status) => ({
    label: status,
    value: orders.filter((o) => o.status === status).length,
  }))

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <button onClick={resetForm} className="btn-primary px-5 py-2">{editingId ? 'Add New Product' : 'Clear Form'}</button>
      </div>

      {error && <div className="mb-6 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-4 rounded-lg shadow"><p className="text-sm text-gray-600">Total Users</p><p className="text-2xl font-bold">{stats.totalUsers || 0}</p></div>
        <div className="bg-white p-4 rounded-lg shadow"><p className="text-sm text-gray-600">Total Products</p><p className="text-2xl font-bold">{stats.totalProducts || 0}</p></div>
        <div className="bg-white p-4 rounded-lg shadow"><p className="text-sm text-gray-600">Top Views</p><p className="text-2xl font-bold">{stats.mostViewed?.[0]?.views || 0}</p></div>
        <div className="bg-white p-4 rounded-lg shadow"><p className="text-sm text-gray-600">Top Purchases</p><p className="text-2xl font-bold">{stats.trending?.[0]?.purchases || 0}</p></div>
      </div>

      <div className="grid lg:grid-cols-5 gap-8 mb-10">
        <form onSubmit={saveProduct} className="lg:col-span-2 bg-white rounded-xl shadow p-6 space-y-4">
          <h2 className="text-xl font-bold">{editingId ? 'Edit Product' : 'Add Product'}</h2>
          <input value={form.name} onChange={(e) => handleChange('name', e.target.value)} placeholder="Product name" className="w-full border rounded-lg p-3" required />
          <textarea value={form.description} onChange={(e) => handleChange('description', e.target.value)} placeholder="Description" className="w-full border rounded-lg p-3 h-24" required />
          <div className="grid grid-cols-2 gap-3">
            <input type="number" value={form.price} onChange={(e) => handleChange('price', e.target.value)} placeholder="Price" className="w-full border rounded-lg p-3" required />
            <input type="number" value={form.stock} onChange={(e) => handleChange('stock', e.target.value)} placeholder="Stock" className="w-full border rounded-lg p-3" required />
          </div>
          <select value={form.category} onChange={(e) => handleChange('category', e.target.value)} className="w-full border rounded-lg p-3">
            <option>Electronics</option>
            <option>Fashion</option>
            <option>Home</option>
            <option>Sports</option>
            <option>Books</option>
          </select>
          <input value={form.image} onChange={(e) => handleChange('image', e.target.value)} placeholder="Image URL (optional)" className="w-full border rounded-lg p-3" />
          <div className="grid grid-cols-2 gap-3">
            <input type="number" min="0" max="5" step="0.1" value={form.rating} onChange={(e) => handleChange('rating', e.target.value)} placeholder="Rating 0-5" className="w-full border rounded-lg p-3" />
            <input type="number" min="0" value={form.numReviews} onChange={(e) => handleChange('numReviews', e.target.value)} placeholder="Reviews count" className="w-full border rounded-lg p-3" />
          </div>
          <input value={form.tags} onChange={(e) => handleChange('tags', e.target.value)} placeholder="Tags comma separated" className="w-full border rounded-lg p-3" />
          <button type="submit" disabled={saving} className="btn-primary w-full py-3">{saving ? 'Saving...' : editingId ? 'Update Product' : 'Add Product'}</button>
        </form>

        <div className="lg:col-span-3 space-y-4">
          {products.map((product) => (
            <div key={product._id} className="bg-white rounded-xl shadow p-4 flex gap-4">
              <img
                src={getImageSrc(product.image, product.category)}
                alt={product.name}
                onError={(e) => {
                  e.currentTarget.src = getFallbackByCategory(product.category)
                }}
                className="w-24 h-24 rounded-lg object-cover"
              />
              
              <div className="flex-1 min-w-0">
                <p className="font-bold truncate">{product.name}</p>
                <p className="text-sm text-gray-500">{product.category}</p>
                <p className="text-sm mt-1">{formatPrice(product.price)} | Stock: {product.stock} | Rating: {product.rating || 0}</p>
                <p className="text-xs text-gray-500 mt-1 truncate">{product.tags?.join(', ') || 'No tags'}</p>
              </div>
              <div className="flex flex-col gap-2">
                <button onClick={() => startEdit(product)} className="px-3 py-1 rounded bg-blue-600 text-white text-sm">Edit</button>
                <button onClick={() => deleteProduct(product._id)} className="px-3 py-1 rounded bg-red-600 text-white text-sm">Delete</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-xl font-bold mb-4">Admin User Management</h2>
          <div className="space-y-3 max-h-[420px] overflow-auto">
            {users.map((u) => (
              <div key={u._id} className="border rounded-lg p-3 flex items-center justify-between">
                <div>
                  <p className="font-semibold">{u.name}</p>
                  <p className="text-sm text-gray-600">{u.email}</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${u.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-700'}`}>
                  {u.role}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-xl font-bold mb-4">Admin Order Management</h2>
          <div className="space-y-3 max-h-[420px] overflow-auto">
            {orders.map((o) => (
              <div key={o._id} className="border rounded-lg p-3">
                <div className="flex justify-between gap-2 mb-2">
                  <div>
                    <p className="font-semibold">#{o._id.slice(-8)} - {o.user?.name || 'Customer'}</p>
                    <p className="text-sm text-gray-600">{o.user?.email || ''}</p>
                  </div>
                  <p className="font-bold">{formatPrice(o.totalPrice)}</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={o.status}
                    onChange={(e) => updateOrderStatus(o._id, e.target.value)}
                    className="border rounded p-2 text-sm"
                  >
                    <option>Pending</option>
                    <option>Processing</option>
                    <option>Shipped</option>
                    <option>Delivered</option>
                    <option>Cancelled</option>
                  </select>
                  <select
                    value={o.paymentStatus}
                    onChange={(e) => updatePaymentStatus(o._id, e.target.value)}
                    className="border rounded p-2 text-sm"
                  >
                    <option>Pending</option>
                    <option>Paid</option>
                    <option>Failed</option>
                  </select>
                </div>
                <p className="text-xs text-gray-500 mt-2">Tracking: {o.trackingId || 'N/A'}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-8 mt-8">
        <SimpleBarChart title="Products by Category" data={categoryCounts} color="bg-indigo-500" />
        <SimpleBarChart title="Orders by Status" data={orderStatusCounts} color="bg-rose-500" />
      </div>
    </div>
  )
}

export default AdminDashboard

