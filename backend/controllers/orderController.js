const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');

const FREE_SHIPPING_THRESHOLD = 999;
const STANDARD_SHIPPING_FEE = 79;
const VALID_STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

// POST /api/orders - Place a new order
const placeOrder = async (req, res) => {
    const decrementedItems = [];

    try {
        const { shippingAddress, paymentMethod = 'Cash on Delivery', items: bodyItems } = req.body;

        if (
            !shippingAddress ||
            !shippingAddress.fullName ||
            !shippingAddress.phone ||
            !shippingAddress.addressLine ||
            !shippingAddress.city ||
            !shippingAddress.state ||
            !shippingAddress.postalCode
        ) {
            return res.status(400).json({
                message: 'Complete shipping address is required'
            });
        }

        // Load items from request or fallback to user's MongoDB cart
        let sourceItems = Array.isArray(bodyItems) && bodyItems.length > 0 ? bodyItems : null;
        if (!sourceItems) {
            const dbCart = await Cart.findOne({ user: req.user.id });
            if (dbCart && dbCart.items.length > 0) {
                sourceItems = dbCart.items.map((item) => ({
                    productId: item.product,
                    quantity: item.quantity
                }));
            }
        }

        if (!sourceItems || sourceItems.length === 0) {
            return res.status(400).json({ message: 'Your cart is empty' });
        }

        const orderItems = [];
        let subtotal = 0;

        for (const entry of sourceItems) {
            const productId = entry.productId || entry._id || entry.product;
            const quantity = Number(entry.quantity);

            if (!productId || Number.isNaN(quantity) || quantity < 1) {
                throw new Error('Invalid item or quantity in order');
            }

            // Atomically check and decrement stock
            const updatedProduct = await Product.findOneAndUpdate(
                { _id: productId, stock: { $gte: quantity } },
                { $inc: { stock: -quantity } },
                { new: true }
            );

            if (!updatedProduct) {
                const existingProduct = await Product.findById(productId);
                if (!existingProduct) {
                    throw new Error('One of the products in your cart is no longer available');
                }
                throw new Error(
                    `Insufficient stock for ${existingProduct.name}. Available: ${existingProduct.stock}`
                );
            }

            decrementedItems.push({ productId: updatedProduct._id, quantity });

            orderItems.push({
                product: updatedProduct._id,
                name: updatedProduct.name,
                price: updatedProduct.price,
                image: updatedProduct.image,
                quantity
            });

            subtotal += updatedProduct.price * quantity;
        }

        const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
        const totalAmount = subtotal + shippingFee;

        const order = await Order.create({
            user: req.user.id,
            items: orderItems,
            shippingAddress: {
                fullName: shippingAddress.fullName.trim(),
                phone: shippingAddress.phone.trim(),
                addressLine: shippingAddress.addressLine.trim(),
                city: shippingAddress.city.trim(),
                state: shippingAddress.state.trim(),
                postalCode: shippingAddress.postalCode.trim()
            },
            paymentMethod,
            subtotal,
            shippingFee,
            totalAmount,
            status: 'Pending'
        });

        // Clear user's persisted cart after successful order creation
        await Cart.findOneAndUpdate(
            { user: req.user.id },
            { items: [] },
            { upsert: true }
        );

        res.status(201).json({
            message: 'Order placed successfully!',
            order
        });
    } catch (error) {
        // Rollback any stock decrements if a subsequent item failed
        for (const item of decrementedItems) {
            await Product.findByIdAndUpdate(item.productId, {
                $inc: { stock: item.quantity }
            });
        }
        res.status(400).json({ message: error.message || 'Unable to place order' });
    }
};

// GET /api/orders/my-orders - Get logged-in user's order history
const getMyOrders = async (req, res) => {
    try {
        const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
        res.status(200).json(orders);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// GET /api/orders/:id - Get single order details (owner or admin)
const getOrderById = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id).populate('user', 'name email');

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        const isOwner = order.user && order.user._id.toString() === req.user.id;
        if (!isOwner && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied' });
        }

        res.status(200).json(order);
    } catch (error) {
        res.status(400).json({ message: 'Invalid order ID' });
    }
};

// GET /api/orders - Admin: Get all orders
const getAllOrders = async (req, res) => {
    try {
        const orders = await Order.find()
            .populate('user', 'name email')
            .sort({ createdAt: -1 });
        res.status(200).json(orders);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// PUT /api/orders/:id/status - Admin: Update order status
const updateOrderStatus = async (req, res) => {
    try {
        const { status } = req.body;

        if (!VALID_STATUSES.includes(status)) {
            return res.status(400).json({
                message: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`
            });
        }

        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        const previousStatus = order.status;
        if (previousStatus === status) {
            const populated = await Order.findById(order._id).populate('user', 'name email');
            return res.status(200).json({
                message: 'Order status updated',
                order: populated
            });
        }

        // Restore stock if order transitions to Cancelled
        if (status === 'Cancelled' && previousStatus !== 'Cancelled') {
            for (const item of order.items) {
                await Product.findByIdAndUpdate(item.product, {
                    $inc: { stock: item.quantity }
                });
            }
        } else if (previousStatus === 'Cancelled' && status !== 'Cancelled') {
            // Re-deduct stock if admin moves a Cancelled order back to active
            for (const item of order.items) {
                const updated = await Product.findOneAndUpdate(
                    { _id: item.product, stock: { $gte: item.quantity } },
                    { $inc: { stock: -item.quantity } }
                );
                if (!updated) {
                    return res.status(400).json({
                        message: `Insufficient stock to reactivate order for ${item.name}`
                    });
                }
            }
        }

        order.status = status;
        await order.save();

        const updatedOrder = await Order.findById(order._id).populate('user', 'name email');
        res.status(200).json({
            message: 'Order status updated successfully',
            order: updatedOrder
        });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

module.exports = {
    placeOrder,
    getMyOrders,
    getOrderById,
    getAllOrders,
    updateOrderStatus
};
