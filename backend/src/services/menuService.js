"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMenuByCategory = getMenuByCategory;
const redis_js_1 = require("../config/redis.js");
//Helper to seed sample data into redis if it doesn't exits yet
async function seedMenuIfNeeded(category) {
    const hashKey = `menu:category:${category.toLowerCase()}`;
    const exists = await redis_js_1.redisClient.exists(hashKey);
    if (!exists) {
        if (category.toLowerCase() === 'beverages') {
            await redis_js_1.redisClient.hSet(hashKey, {
                'item_1': JSON.stringify({ id: '1', name: "Cold Coffee", price: '120' }),
                'item_2': JSON.stringify({ id: '2', name: "Lemon Ice Tea", price: '90' })
            });
        }
        else if (category.toLowerCase() === 'pizzas') {
            await redis_js_1.redisClient.hSet(hashKey, {
                'item_1': JSON.stringify({ id: '3', name: "Marghertica Pizza", price: '349' }),
                'item_2': JSON.stringify({ id: '4', name: "FarmHoust Pizza", price: '429' })
            });
        }
    }
}
//fetch menuitems from redis hash
async function getMenuByCategory(category) {
    const hashKey = `menu:category:${category.toLowerCase()}`;
    await seedMenuIfNeeded(category);
    //retrieve all fields and values from redis hash
    console.log(`[Redis lookup] fetching category , ${category} from redis hash...`);
    const rawItems = await redis_js_1.redisClient.hGetAll(hashKey);
    //convert hash values json string back into array of objects
    const menuItems = Object.values(rawItems).map((itemStr) => JSON.parse(itemStr));
    return menuItems;
}
