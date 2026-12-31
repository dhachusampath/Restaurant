"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.placeOrderHandler = placeOrderHandler;
exports.updateTableHandler = updateTableHandler;
exports.getActivityLogsHandler = getActivityLogsHandler;
const posCoreService_js_1 = require("../services/posCoreService.js");
//Handling placing a new order(using Redis string incr)
async function placeOrderHandler(req, res) {
    try {
        const orderId = await (0, posCoreService_js_1.getNextOrderNumber)();
        await (0, posCoreService_js_1.logRecentActivity)(`Order ${orderId} placed successfully`);
        res.status(201).json({
            success: true,
            message: `Order ${orderId} placed successfully`,
            orderId
        });
    }
    catch (error) {
        res.status(500).json({ sucess: false, error: error.message });
    }
}
//Handle updating table status (uses Redis Hashes)
async function updateTableHandler(req, res) {
    try {
        const { tableNumber } = req.params;
        const { status, capacity } = req.body;
        await (0, posCoreService_js_1.updateTableMeta)(Number(tableNumber), status, Number(capacity));
        await (0, posCoreService_js_1.logRecentActivity)(`Table ${tableNumber} status updated to ${status}`);
        res.status(200).json({
            success: true,
            message: `Table ${tableNumber} updated successfully in Redis hash`
        });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
}
//Handle fetching recent restaurant activity logs (uses Redis lists)
async function getActivityLogsHandler(req, res) {
    try {
        const logs = await (0, posCoreService_js_1.getRecentActivities)(10);
        res.status(200).json({
            success: true,
            count: logs.length,
            logs
        });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
}
