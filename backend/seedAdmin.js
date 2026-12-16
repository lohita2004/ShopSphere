require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

const seedAdmin = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        const adminEmail = process.env.ADMIN_EMAIL || 'admin@shopsphere.com';
        const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';
        const adminName = process.env.ADMIN_NAME || 'ShopSphere Admin';

        const existingAdmin = await User.findOne({ email: adminEmail });

        if (existingAdmin) {
            existingAdmin.role = 'admin';
            await existingAdmin.save();
            console.log(`Admin role verified for ${adminEmail}`);
        } else {
            const hashedPassword = await bcrypt.hash(adminPassword, 10);
            await User.create({
                name: adminName,
                email: adminEmail,
                password: hashedPassword,
                role: 'admin'
            });
            console.log(`Admin user created: ${adminEmail}`);
        }
    } catch (error) {
        console.error('Error seeding admin:', error.message);
    } finally {
        await mongoose.disconnect();
    }
};

seedAdmin();
