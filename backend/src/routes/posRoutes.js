import { Router } from "express";
import {
  placeOrderHandler,
  updateTableHandler,
  getActivityLogsHandler,
} from "../controllers/posController.js";
import { getMenuHandler } from "../controllers/menuController.js";

const router = Router();

router.post("/orders", placeOrderHandler);
router.put("/tables/:tableNumber", updateTableHandler);
router.get("/activities", getActivityLogsHandler);
router.get("/menu/:category", getMenuHandler);

export default router;
