// CampusConnect - MySQL Database Connection
// Add your required author identification here.

const mysql = require('mysql2/promise');

const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: process.env.DB_PASSWORD,
    database: 'campusconnect',
    waitForConnections: true,
    connectionLimit: 10
});

module.exports = db;