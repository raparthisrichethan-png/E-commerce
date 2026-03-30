import express from "express";
import {
  getMostViewedProducts,
  getTrendingProducts,
} from "../controllers/productController.js";
import { getDashboardStats } from "../controllers/analyticsController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/most-viewed", getMostViewedProducts);
router.get("/trending", getTrendingProducts);
router.get("/dashboard", protect, adminOnly, getDashboardStats);

export default router;