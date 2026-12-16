const Product = require('../models/Product');

// GET all products with optional search, category, price range, and sort
const getProducts = async (req, res) => {
    try {
        const { search, category, minPrice, maxPrice, sort } = req.query;
        const query = {};

        if (search && search.trim()) {
            query.$or = [
                { name: { $regex: search.trim(), $options: 'i' } },
                { description: { $regex: search.trim(), $options: 'i' } }
            ];
        }

        if (category && category !== 'All') {
            query.category = category;
        }

        if (minPrice !== undefined && minPrice !== '') {
            const min = Number(minPrice);
            if (!Number.isNaN(min)) {
                query.price = { ...query.price, $gte: min };
            }
        }

        if (maxPrice !== undefined && maxPrice !== '') {
            const max = Number(maxPrice);
            if (!Number.isNaN(max)) {
                query.price = { ...query.price, $lte: max };
            }
        }

        let sortOption = { createdAt: -1 };
        if (sort === 'price_asc') {
            sortOption = { price: 1 };
        } else if (sort === 'price_desc') {
            sortOption = { price: -1 };
        } else if (sort === 'name_asc') {
            sortOption = { name: 1 };
        }

        const products = await Product.find(query).sort(sortOption);
        res.status(200).json(products);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// GET single product by ID
const getProductById = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }
        res.status(200).json(product);
    } catch (error) {
        res.status(400).json({ message: 'Invalid product ID' });
    }
};

// ADD new product (Admin)
const createProduct = async (req, res) => {
    try {
        const { name, description, price, category, image, stock } = req.body;

        if (!name || !description || price === undefined || !category) {
            return res.status(400).json({
                message: 'Name, description, price, and category are required'
            });
        }

        const product = await Product.create({
            name: name.trim(),
            description: description.trim(),
            price: Number(price),
            category: category.trim(),
            image: image ? image.trim() : '',
            stock: stock !== undefined ? Number(stock) : 0
        });

        res.status(201).json({
            message: 'Product added successfully',
            product
        });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// UPDATE product / inventory (Admin)
const updateProduct = async (req, res) => {
    try {
        const updates = { ...req.body };
        if (updates.price !== undefined) {
            updates.price = Number(updates.price);
        }
        if (updates.stock !== undefined) {
            updates.stock = Number(updates.stock);
        }

        const updatedProduct = await Product.findByIdAndUpdate(
            req.params.id,
            updates,
            { new: true, runValidators: true }
        );

        if (!updatedProduct) {
            return res.status(404).json({ message: 'Product not found' });
        }

        res.status(200).json({
            message: 'Product updated successfully',
            product: updatedProduct
        });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// DELETE product (Admin)
const deleteProduct = async (req, res) => {
    try {
        const deletedProduct = await Product.findByIdAndDelete(req.params.id);

        if (!deletedProduct) {
            return res.status(404).json({ message: 'Product not found' });
        }

        res.status(200).json({ message: 'Product deleted successfully' });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

module.exports = {
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct
};
