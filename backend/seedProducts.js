
require('dotenv').config();

const mongoose = require('mongoose');
const Product = require('./models/Product');

const products = [
    {
        name: 'Wireless Headphones',
        description: 'High quality wireless headphones with clear sound.',
        price: 1499,
        category: 'Electronics',
        image: 'https://placehold.co/300x300?text=Headphones',
        stock: 20
    },
    {
        name: 'Smart Watch',
        description: 'Smart watch with fitness tracking features.',
        price: 1999,
        category: 'Accessories',
        image: 'https://placehold.co/300x300?text=Smart+Watch',
        stock: 15
    },
    {
        name: 'Running Shoes',
        description: 'Comfortable shoes for daily running.',
        price: 1799,
        category: 'Fashion',
        image: 'https://placehold.co/300x300?text=Shoes',
        stock: 25
    },
    {
        name: 'Premium Backpack',
        description: 'Durable backpack for travel and college.',
        price: 999,
        category: 'Fashion',
        image: 'https://placehold.co/300x300?text=Backpack',
        stock: 30
    },
    {
        name: 'Digital Camera',
        description: 'Digital camera for capturing memorable moments.',
        price: 8999,
        category: 'Electronics',
        image: 'https://placehold.co/300x300?text=Camera',
        stock: 8
    },
    {
        name: 'Sunglasses',
        description: 'Stylish sunglasses for everyday use.',
        price: 799,
        category: 'Accessories',
        image: 'https://placehold.co/300x300?text=Sunglasses',
        stock: 18
    },
    {
        name: 'Bluetooth Speaker',
        description: 'Portable speaker with powerful sound.',
        price: 1299,
        category: 'Electronics',
        image: 'https://placehold.co/300x300?text=Speaker',
        stock: 12
    },
    {
        name: 'Travel Bottle',
        description: 'Reusable bottle for daily travel.',
        price: 499,
        category: 'Lifestyle',
        image: 'https://placehold.co/300x300?text=Bottle',
        stock: 40
    }
];

const seedProducts = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        await Product.deleteMany({});
        await Product.insertMany(products);

        console.log('8 Products added successfully!');
    } catch (error) {
        console.log('Error:', error.message);
    } finally {
        await mongoose.disconnect();
    }
};

seedProducts();
