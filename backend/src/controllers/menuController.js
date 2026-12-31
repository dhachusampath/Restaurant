"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMenuHandler = getMenuHandler;
const menuService_js_1 = require("../services/menuService.js");
async function getMenuHandler(req, res) {
    try {
        // Force category to be a string (or fallback to an empty string if undefined)
        const category = Array.isArray(req.params.category)
            ? req.params.category[0]
            : (req.params.category || '');
        const items = await (0, menuService_js_1.getMenuByCategory)(category);
        res.status(200).json({
            success: true,
            category,
            storage: 'Pure Redis Hash',
            count: items.length,
            data: items
        });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
}
