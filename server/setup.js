import bcrypt from 'bcryptjs';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

async function createAdminUser() {
    try {
        // Create connection
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'wifi_attendance'
        });

        console.log('✅ Connected to database');

        // Hash password
        const hashedPassword = await bcrypt.hash('admin123', 10);

        // Insert admin user
        const [result] = await connection.execute(
            `INSERT INTO users (name, email, password, role) 
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE password = ?`,
            ['Admin User', 'admin@system.com', hashedPassword, 'admin', hashedPassword]
        );

        console.log('✅ Admin user created successfully');
        console.log('📧 Email: admin@system.com');
        console.log('🔑 Password: admin123');
        console.log('\n⚠️  Please change the password after first login!');

        await connection.end();
    } catch (error) {
        console.error('❌ Setup failed:', error.message);
        process.exit(1);
    }
}

createAdminUser();
