"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getNextOrderNumber = getNextOrderNumber;
exports.updateTableMeta = updateTableMeta;
exports.getTableMeta = getTableMeta;
exports.logRecentActivity = logRecentActivity;
exports.getRecentActivities = getRecentActivities;
const redis_js_1 = require("../config/redis.js");
// 1. STRINGS: Atomic Order Counter
// Redis Strings support atomic increments (`INCR`), preventing race conditions 
// when multiple cashiers or customers place orders simultaneously.
async function getNextOrderNumber() {
    const nextId = await redis_js_1.redisClient.incr('restaurant:order_counter');
    return nextId;
}
// 2. HASHES: Table Metadata Management
// Redis Hashes (`HSET`, `HGETALL`) store flat key-value pairs inside a single key.
// Ideal for tracking individual table states without parsing a full JSON tree.
async function updateTableMeta(tableNumber, status, capacity) {
    const key = `table:meta:${tableNumber}`;
    await redis_js_1.redisClient.hSet(key, {
        status: status,
        capacity: capacity.toString(),
        updatedAt: new Date().toISOString()
    });
}
async function getTableMeta(tableNumber) {
    const key = `table:meta:${tableNumber}`;
    return await redis_js_1.redisClient.hGetAll(key);
}
// 3. LISTS: Append-Only Activity Feed
// Redis Lists (`LPUSH`, `LTRIM`, `LRANGE`) act as fast FIFO queues or rolling logs.
// Here we log recent restaurant actions and trim the list to the latest 50 entries.
async function logRecentActivity(message) {
    const listkey = 'restaurant:activity_log';
    await redis_js_1.redisClient.lPush(listkey, `[${new Date().toLocaleTimeString()}]  ${message}`);
    await redis_js_1.redisClient.lTrim(listkey, 0, 49);
}
async function getRecentActivities(limit = 10) {
    const listKey = 'restaurant:activity_log';
    return await redis_js_1.redisClient.lRange(listKey, 0, limit - 1);
}
