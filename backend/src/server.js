"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const redis_js_1 = require("./config/redis.js");
const posRoutes_js_1 = __importDefault(require("./routes/posRoutes.js"));
const app = (0, express_1.default)();
const PORT = process.env.PORT || 3000;
app.use(express_1.default.json());
app.use('/api', posRoutes_js_1.default);
async function startServer() {
    try {
        await (0, redis_js_1.connectRedis)();
        app.listen(PORT, () => {
            console.log(`Restaurant POS server running on port ${PORT}`);
        });
    }
    catch (error) {
        console.error("Failed to start  server", error);
        process.exit(1);
    }
}
startServer();
