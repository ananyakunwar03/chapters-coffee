const express = require('express')
const router = express.Router();
const MenuItem = require ('../models/MenuItem');

//get all menu items
router.get('/', async (req,res) => {
    const items = await MenuItem.find();
    res.json(items);
});

//add new menu items
router.post('/', async (req,res) => {
    const item = new MenuItem (req.body);
    await item.save();
    res.json(item);
});

module.exports = router;