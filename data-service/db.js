const { Pool } = require('pg');

module.exports = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'BlueWatch',
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT) || 5432
});