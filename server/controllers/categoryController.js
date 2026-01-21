const { Category } = require('../models/associations');

exports.getAllCategories = async (req, res) => {
    try {
        const categories = await Category.findAll();
        res.json(categories);
    } catch (e) {
        res.status(500).json({ error: "Ошибка сервера" });
    }
};