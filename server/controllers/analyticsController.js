import Product from "../models/Product.js";
import User from "../models/User.js";
import Order from "../models/Order.js";
import { getUserGrowth } from "../services/analyticsService.js";

export const getDashboardStats = async (req, res) => {
  try {
    const totalProducts = await Product.countDocuments();
    const totalUsers = await User.countDocuments();
    const totalOrders = await Order.countDocuments();
    const revenueAgg = await Order.aggregate([
      { $group: { _id: null, revenue: { $sum: "$totalPrice" } } },
    ]);
    const totalRevenue = revenueAgg[0]?.revenue || 0;

    const mostViewed = await Product.find().sort({ views: -1 }).limit(3);
    const trending = await Product.find().sort({ purchases: -1 }).limit(3);
    const userGrowth = await getUserGrowth();

    res.json({
      totalProducts,
      totalUsers,
      totalOrders,
      totalRevenue,
      mostViewed,
      trending,
      userGrowth,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

