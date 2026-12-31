import { Request, Response } from 'express';
import {
  getNextOrderNumber,
  updateTableMeta,
  logRecentActivity,
  getRecentActivities,
  getMenuByCategory,
} from '../services/posCoreService.js';
import { orderQueue } from '../queues/orderQueue.js';
import type { OrderItem } from '../models/posModels.js';

interface OrderBody {
  tableNumber: number;
  items: OrderItem[];
}

export async function placeOrderHandler(req: Request<{}, {}, OrderBody>, res: Response) {
  try {
    const { items, tableNumber } = req.body;
    if (!items || !Array.isArray(items) || items.length === 0 || !tableNumber) {
      return res.status(400).json({ success: false, error: 'Missing tableNumber or items' });
    }

    const orderNumber = await getNextOrderNumber();
    await logRecentActivity(`Order ${orderNumber} placed for table ${tableNumber}`);

    await orderQueue.add(
      'process-order',
      { orderNumber, tableNumber, items },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 1000 },
      }
    );

    return res.status(201).json({
      success: true,
      message: 'Order accepted and dispatched to background queue',
      orderNumber,
      tableNumber,
      items,
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function updateTableHandler(req: Request, res: Response) {
  try {
    const { tableNumber } = req.params;
    const { status, capacity } = req.body;
    const parsedNum = Number(tableNumber);

    if (Number.isNaN(parsedNum) || !status || capacity === undefined) {
      return res
        .status(400)
        .json({ success: false, error: 'Invalid tableNumber, status, or capacity' });
    }

    await updateTableMeta(parsedNum, status, Number(capacity));
    await logRecentActivity(`Table ${parsedNum} updated status to ${status}`);

    return res.status(200).json({
      success: true,
      message: `Table ${parsedNum} metadata updated in Redis`,
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function getMenuHandler(req: Request, res: Response) {
  try {
    const category = Array.isArray(req.params.category)
      ? req.params.category[0]
      : req.params.category;

    if (!category) {
      return res.status(400).json({ success: false, error: 'Category parameter is required' });
    }

    const items = await getMenuByCategory(category);
    return res.status(200).json({
      success: true,
      category,
      storage: 'Redis Cache-Aside Pattern',
      count: items.length,
      data: items,
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: (error as Error).message });
  }
}

export async function getActivityLogsHandler(_req: Request, res: Response) {
  try {
    const activities = await getRecentActivities(10);
    return res.status(200).json({ success: true, activities });
  } catch (error) {
    return res.status(500).json({ success: false, error: (error as Error).message });
  }
}