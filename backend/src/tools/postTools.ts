import type { ChatCompletionTool } from 'openai/resources/chat/completions';
import {
  getNextOrderNumber,
  logRecentActivity,
} from '../services/posCoreService.js';
import { orderQueue } from '../queues/orderQueue.js';
import { pool } from '../config/db.js';
import { redisClient } from '../config/redis.js';
import type { StaffRole } from '../models/posModels.js';

export interface AuthenticatedStaff {
  id: number;
  username: string;
  role: StaffRole;
}

type RedisLikeClient = {
  type: (key: string) => Promise<string>;
  get: (key: string) => Promise<string | null>;
  hGetAll?: (key: string) => Promise<Record<string, string>>;
  hgetall?: (key: string) => Promise<Record<string, string>>;
  lRange?: (key: string, start: number, stop: number) => Promise<string[]>;
  lrange?: (key: string, start: number, stop: number) => Promise<string[]>;
};

function getRedis(): RedisLikeClient {
  return redisClient as unknown as RedisLikeClient;
}

async function getListRange(
  key: string,
  start: number,
  stop: number
): Promise<string[]> {
  const client = getRedis();

  if (typeof client.lRange === 'function') {
    return client.lRange(key, start, stop);
  }
  if (typeof client.lrange === 'function') {
    return client.lrange(key, start, stop);
  }

  throw new Error('Redis client does not support lRange or lrange.');
}

async function readTableFromRedis(tableNumber: number): Promise<unknown> {
  const client = getRedis();
  const key = `pos:table:${tableNumber}`;
  const keyType = await client.type(key);

  if (keyType === 'hash') {
    const hashData =
      typeof client.hGetAll === 'function'
        ? await client.hGetAll(key)
        : typeof client.hgetall === 'function'
          ? await client.hgetall(key)
          : {};
    return Object.keys(hashData).length > 0 ? hashData : 'UNKNOWN';
  }

  if (keyType === 'string') {
    const raw = await client.get(key);
    if (!raw) return 'UNKNOWN';
    try {
      return JSON.parse(raw);
    } catch {
      return raw;
    }
  }

  return 'UNKNOWN';
}

export const posToolDefinitions: ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'create_kitchen_order',
      description:
        'Submit a customer order for a table so the order is queued for the kitchen to prepare.',
      parameters: {
        type: 'object',
        properties: {
          tableNumber: {
            type: 'number',
            description: 'Table number placing the order',
          },
          items: {
            type: 'array',
            description: 'Items ordered for the table',
            items: {
              type: 'object',
              properties: {
                menuItemId: { type: 'number' },
                name: { type: 'string' },
                quantity: { type: 'number' },
                price: { type: 'number' },
              },
              required: ['name', 'quantity', 'price'],
            },
          },
        },
        required: ['tableNumber', 'items'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'complete_and_bill_order',
      description:
        'Mark an order as prepared and served to the table, and calculate the total cost for the manager.',
      parameters: {
        type: 'object',
        properties: {
          orderNumber: {
            type: 'number',
            description:
              'The order number that has been prepared by the kitchen and served',
          },
          tableNumber: {
            type: 'number',
            description: 'Optional table number if orderNumber is not specified',
          },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_table_status',
      description: 'Get the current status of a restaurant table from Redis.',
      parameters: {
        type: 'object',
        properties: {
          tableNumber: {
            type: 'number',
            description: 'Table number, e.g. 4',
          },
        },
        required: ['tableNumber'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_active_orders',
      description: 'List active or unbilled orders from PostgreSQL.',
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_recent_activities',
      description:
        'Get recent floor, kitchen, and billing activity logs from Redis.',
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },
];

export async function executePosTool(
  toolName: string,
  rawArgs: string,
  staff: AuthenticatedStaff
): Promise<unknown> {
  let args: Record<string, unknown> = {};
  if (rawArgs) {
    try {
      args = JSON.parse(rawArgs) as Record<string, unknown>;
    } catch {
      return { error: 'Invalid JSON arguments passed to tool.' };
    }
  }

  switch (toolName) {
    case 'create_kitchen_order': {
      if (!['ADMIN', 'MANAGER', 'WAITER'].includes(staff.role)) {
        return { error: `Forbidden: role ${staff.role} cannot place orders.` };
      }

      const tableNumber = Number(args.tableNumber);
      const items = Array.isArray(args.items) ? args.items : [];

      if (!tableNumber || items.length === 0) {
        return {
          error: 'tableNumber and at least one item are required.',
        };
      }

      const orderNumber = await getNextOrderNumber();

      await orderQueue.add('process-order', {
        orderNumber,
        tableNumber,
        items,
        status: 'SENT_TO_KITCHEN',
        createdBy: staff.username,
      });

      await logRecentActivity(
        `Order #${orderNumber} for Table ${tableNumber} sent to kitchen by ${staff.username} (${staff.role})`
      );

      return {
        success: true,
        orderNumber,
        tableNumber,
        status: 'SENT_TO_KITCHEN',
        items,
      };
    }

    case 'complete_and_bill_order': {
      if (!['ADMIN', 'MANAGER'].includes(staff.role)) {
        return {
          error: `Forbidden: only MANAGER or ADMIN can finalize billing and view manager cost summaries (current role: ${staff.role}).`,
        };
      }

      const queryText = args.orderNumber
        ? `SELECT id, order_number, table_number, status, items
           FROM orders
           WHERE order_number = $1
           LIMIT 1`
        : `SELECT id, order_number, table_number, status, items
           FROM orders
           WHERE table_number = $1 AND status != 'SERVED_AND_BILLED'
           ORDER BY id DESC
           LIMIT 1`;

      const paramValue = args.orderNumber
        ? Number(args.orderNumber)
        : Number(args.tableNumber);

      if (!paramValue) {
        return { error: 'Provide either orderNumber or tableNumber.' };
      }

      const result = await pool.query(queryText, [paramValue]);
      if (result.rows.length === 0) {
        return { error: 'Matching order not found in PostgreSQL yet.' };
      }

      const order = result.rows[0];
      const itemsList: Array<{ price?: number; quantity?: number }> = Array.isArray(
        order.items
      )
        ? order.items
        : [];

      const totalCost = itemsList.reduce((sum, item) => {
        const price = Number(item.price) || 0;
        const qty = Number(item.quantity) || 1;
        return sum + price * qty;
      }, 0);

      await pool.query(
        `UPDATE orders SET status = 'SERVED_AND_BILLED' WHERE id = $1`,
        [order.id]
      );

      await logRecentActivity(
        `Order #${order.order_number} (Table ${order.table_number}) served & billed for ₹${totalCost} by ${staff.username}`
      );

      return {
        success: true,
        orderNumber: order.order_number,
        tableNumber: order.table_number,
        status: 'SERVED_AND_BILLED',
        totalCostForManager: totalCost,
      };
    }

    case 'get_table_status': {
      const tableNumber = Number(args.tableNumber);
      if (!tableNumber) {
        return { error: 'tableNumber is required.' };
      }
      const status = await readTableFromRedis(tableNumber);
      return { tableNumber, status };
    }

    case 'get_active_orders': {
      const res = await pool.query(
        `SELECT order_number, table_number, status, items
         FROM orders
         WHERE status != 'SERVED_AND_BILLED'
         ORDER BY id DESC
         LIMIT 15`
      );
      return { count: res.rows.length, orders: res.rows };
    }

    case 'get_recent_activities': {
      const rawLogs = await getListRange('pos:activities', 0, 14);
      const logs = rawLogs.map((entry) => {
        try {
          return JSON.parse(entry);
        } catch {
          return entry;
        }
      });
      return { count: logs.length, logs };
    }

    default:
      return { error: `Unknown tool: ${toolName}` };
  }
}