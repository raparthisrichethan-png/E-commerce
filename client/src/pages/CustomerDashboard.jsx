import { Link } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import apiClient from '../api/client'
import { getFallbackByCategory, getImageSrc, formatPrice } from '../utils/imageUtils'
import SimpleBarChart from '../components/SimpleBarChart'
import ProductCard from '../components/ProductCard'

const CustomerDashboard = () => {
  const { user } = useAuth()
  const [cartItems, setCartItems] = useState([])
  const [orders, setOrders] = useState([])
  const [activity, setActivity] = useState({})
  const [recommendations, setRecommendations] = useState([])
  const [recLoading, setRecLoading] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cartRes, ordersRes, activityRes] = await Promise.all([
          apiClient.get('/api/cart'),
          apiClient.get('/api/orders/myorders'),
          apiClient.get('/api/users/activity'),
        ])
        setCartItems(cartRes.data?.items || [])
        setOrders(ordersRes.data || [])
        setActivity(activityRes.data || {})
      } catch (error) {
        console.error('Customer dashboard error:', error)
      }
    }
    fetchData()
  }, [])

  useEffect(() => {
    const uid = user?._id || user?.id
    if (!uid) return
    setRecLoading(true)
    apiClient
      .get(`/api/recommend/user/${uid}`)
      .then((res) => setRecommendations(res.data?.recommendations || []))
      .catch(() => setRecommendations([]))
      .finally(() => setRecLoading(false))
  }, [user])

  const latestOrder = orders[0]
  const totalCartValue = cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0)
  const userChartData = useMemo(
    () => [
      { label: 'Purchases', value: activity.totalPurchases || 0 },
      { label: 'Browsing Sessions', value: activity.totalBrowsingSessions || 0 },
      { label: 'Login Count', value: activity.loginCount || 0 },
    ],
    [activity]
  )

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold text-gray-900 mb-2">Customer Dashboard</h1>
      <p className="text-gray-600 mb-8">Welcome back, {user?.name || 'Customer'}.</p>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Link to="/products" className="bg-white rounded-xl shadow p-6 hover:shadow-lg transition">
          <h2 className="text-xl font-bold mb-2">Browse Products</h2>
          <p className="text-gray-600">Explore categories and new arrivals.</p>
        </Link>

        <Link to="/cart" className="bg-white rounded-xl shadow p-6 hover:shadow-lg transition">
          <h2 className="text-xl font-bold mb-2">Your Cart</h2>
          <p className="text-gray-600">Review items and proceed to checkout.</p>
        </Link>

        <Link to="/profile" className="bg-white rounded-xl shadow p-6 hover:shadow-lg transition">
          <h2 className="text-xl font-bold mb-2">Profile</h2>
          <p className="text-gray-600">Update personal preferences and account details.</p>
        </Link>

        <Link to="/orders" className="bg-white rounded-xl shadow p-6 hover:shadow-lg transition">
          <h2 className="text-xl font-bold mb-2">Track Orders</h2>
          <p className="text-gray-600">View order status and tracking details.</p>
        </Link>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mt-8">
        <div className="bg-white rounded-xl shadow p-5">
          <h3 className="text-lg font-bold mb-3">Cart Snapshot</h3>
          <p className="text-sm text-gray-600 mb-2">Items: <span className="font-semibold">{cartItems.reduce((s, i) => s + i.quantity, 0)}</span></p>
          <p className="text-sm text-gray-600 mb-3">Value: <span className="font-semibold">{formatPrice(totalCartValue)}</span></p>
          <div className="space-y-2 max-h-44 overflow-auto">
            {cartItems.length === 0 ? (
              <p className="text-sm text-gray-500">No items in cart.</p>
            ) : (
              cartItems.map((item) => (
                <div key={item._id} className="flex items-center gap-2 border rounded p-2">
                  <img
                    src={getImageSrc(item.image, item.category)}
                    alt={item.name}
                    className="h-10 w-10 rounded object-cover"
                    onError={(e) => {
                      e.currentTarget.src = getFallbackByCategory(item.category)
                    }}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{item.name}</p>
                    <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow p-5">
          <h3 className="text-lg font-bold mb-3">Latest Order</h3>
          {!latestOrder ? (
            <p className="text-sm text-gray-500">No order placed yet.</p>
          ) : (
            <>
              <p className="text-sm">Order ID: <span className="font-semibold">#{latestOrder._id.slice(-8)}</span></p>
              <p className="text-sm">Status: <span className="font-semibold">{latestOrder.status}</span></p>
              <p className="text-sm">Payment: <span className="font-semibold">{latestOrder.paymentStatus}</span></p>
              <p className="text-sm">Tracking: <span className="font-semibold">{latestOrder.trackingId || 'N/A'}</span></p>
              <p className="text-lg font-bold mt-2">{formatPrice(latestOrder.totalPrice)}</p>
            </>
          )}
        </div>

        <SimpleBarChart title="Your Activity Analytics" data={userChartData} color="bg-emerald-500" />
      </div>

      <div className="mt-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Recommended for you</h2>
          <Link to="/products" className="text-sm font-semibold text-orange-600 hover:text-orange-700">
            Shop more
          </Link>
        </div>
        {recLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-52 bg-gray-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : recommendations.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {recommendations.slice(0, 8).map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500 bg-white border border-gray-100 rounded-xl p-6">
            Recommendations load when the ML service (port 8000) is running and your account has activity data.
          </p>
        )}
      </div>
    </div>
  )
}

export default CustomerDashboard

