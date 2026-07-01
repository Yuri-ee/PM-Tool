const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function setup() {
  const config = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  };

  console.log('Connecting to MySQL...');
  const connection = await mysql.createConnection(config);

  const schemaPath = path.join(__dirname, 'schema.sql');
  const seedPath = path.join(__dirname, 'seed_masterdata.sql');

  console.log('Running schema.sql...');
  const schema = fs.readFileSync(schemaPath, 'utf8');
  await connection.query(schema);

  console.log('Running seed_masterdata.sql...');
  const seed = fs.readFileSync(seedPath, 'utf8');
  await connection.query(seed);

  await connection.end();
  console.log('Database setup complete.');
}

setup().catch((err) => {
  console.error('Database setup failed:', err.message);
  process.exit(1);
});
