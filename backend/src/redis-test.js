"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const redis_js_1 = require("./config/redis.js");
async function runTest() {
    try {
        await (0, redis_js_1.connectRedis)();
        await redis_js_1.redisClient.set("restaurant:test-key", 'Redis stack working');
        const val = await redis_js_1.redisClient.get("restaurant:test-key");
        console.log("Result from redis", val);
    }
    catch (error) {
        console.error("Failed to run redis test", error);
    }
    finally {
        await redis_js_1.redisClient.quit();
    }
}
runTest();
