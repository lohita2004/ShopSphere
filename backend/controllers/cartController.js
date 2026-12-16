const Cart = require('../models/Cart');
const Product = require('../models/Product');

const formatCartResponse = async (cartDoc) => {
    if (!cartDoc) {
        return { items: [], totalItems: 0, subtotal: 0 };
    }

    await cartDoc.populate('items.product');

    // Prune items whose products were deleted from the catalog
    const validItems = cartDoc.items.filter((entry) => entry.product !== null);
    if (validItems.length !== cartDoc.items.length) {
        cartDoc.items = validItems.map((entry) => ({
            product: entry.product._id,
            quantity: entry.quantity
        }));
        await cartDoc.save();
    }

    const formattedItems = validItems.map((entry) => ({
        _id: entry.product._id,
        name: entry.product.name,
        description: entry.product.description,
        price: entry.product.price,
        category: entry.product.category,
        image: entry.product.image,
        stock: entry.product.stock,
        quantity: entry.quantity
    }));

    const totalItems = formattedItems.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = formattedItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    return { items: formattedItems, totalItems, subtotal };
};

// GET /api/cart
const getCart = async (req, res) => {
    try {
        const cart = await Cart.findOne({ user: req.user.id });
        const data = await formatCartResponse(cart);
        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// POST /api/cart - Add or increment item
const addToCart = async (req, res) => {
    try {
        const { productId, quantity = 1 } = req.body;
        const qty = Number(quantity);

        if (!productId || Number.isNaN(qty) || qty < 1) {
            return res.status(400).json({ message: 'Valid productId and quantity are required' });
        }

        const product = await Product.findById(productId);
        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }

        if (product.stock <= 0) {
            return res.status(400).json({ message: 'Product is out of stock' });
        }

        let cart = await Cart.findOne({ user: req.user.id });
        if (!cart) {
            cart = new Cart({ user: req.user.id, items: [] });
        }

        const existingIndex = cart.items.findIndex(
            (item) => item.product.toString() === productId
        );

        if (existingIndex > -1) {
            const newQty = cart.items[existingIndex].quantity + qty;
            if (newQty > product.stock) {
                return res.status(400).json({
                    message: `Only ${product.stock} unit(s) available in stock`
                });
            }
            cart.items[existingIndex].quantity = newQty;
        } else {
            if (qty > product.stock) {
                return res.status(400).json({
                    message: `Only ${product.stock} unit(s) available in stock`
                });
            }
            cart.items.push({ product: productId, quantity: qty });
        }

        await cart.save();
        const data = await formatCartResponse(cart);
        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// PUT /api/cart/:productId - Set exact item quantity
const updateCartItem = async (req, res) => {
    try {
        const { productId } = req.params;
        const qty = Number(req.body.quantity);

        if (Number.isNaN(qty)) {
            return res.status(400).json({ message: 'Valid quantity is required' });
        }

        let cart = await Cart.findOne({ user: req.user.id });
        if (!cart) {
            return res.status(404).json({ message: 'Cart not found' });
        }

        const itemIndex = cart.items.findIndex(
            (item) => item.product.toString() === productId
        );

        if (itemIndex === -1) {
            return res.status(404).json({ message: 'Item not found in cart' });
        }

        if (qty <= 0) {
            cart.items.splice(itemIndex, 1);
        } else {
            const product = await Product.findById(productId);
            if (!product) {
                cart.items.splice(itemIndex, 1);
            } else if (qty > product.stock) {
                return res.status(400).json({
                    message: `Only ${product.stock} unit(s) available in stock`
                });
            } else {
                cart.items[itemIndex].quantity = qty;
            }
        }

        await cart.save();
        const data = await formatCartResponse(cart);
        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// DELETE /api/cart/:productId - Remove specific item
const removeCartItem = async (req, res) => {
    try {
        const { productId } = req.params;
        const cart = await Cart.findOne({ user: req.user.id });

        if (!cart) {
            return res.status(200).json({ items: [], totalItems: 0, subtotal: 0 });
        }

        cart.items = cart.items.filter(
            (item) => item.product.toString() !== productId
        );

        await cart.save();
        const data = await formatCartResponse(cart);
        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// DELETE /api/cart - Clear entire cart
const clearCart = async (req, res) => {
    try {
        await Cart.findOneAndUpdate(
            { user: req.user.id },
            { items: [] },
            { upsert: true }
        );
        res.status(200).json({ items: [], totalItems: 0, subtotal: 0 });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// POST /api/cart/sync - Merge guest localStorage items into DB cart on login
const syncCart = async (req, res) => {
    try {
        const incomingItems = Array.isArray(req.body.items) ? req.body.items : [];

        let cart = await Cart.findOne({ user: req.user.id });
        if (!cart) {
            cart = new Cart({ user: req.user.id, items: [] });
        }

        for (const incoming of incomingItems) {
            const productId = incoming._id || incoming.productId;
            const qty = Number(incoming.quantity) || 1;
            if (!productId || qty <= 0) continue;

            const product = await Product.findById(productId);
            if (!product || product.stock <= 0) continue;

            const existingIndex = cart.items.findIndex(
                (item) => item.product.toString() === productId.toString()
            );

            if (existingIndex > -1) {
                cart.items[existingIndex].quantity = Math.min(
                    product.stock,
                    Math.max(cart.items[existingIndex].quantity, qty)
                );
            } else {
                cart.items.push({
                    product: product._id,
                    quantity: Math.min(product.stock, qty)
                });
            }
        }

        await cart.save();
        const data = await formatCartResponse(cart);
        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    getCart,
    addToCart,
    updateCartItem,
    removeCartItem,
    clearCart,
    syncCart
};
