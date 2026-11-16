import { config as loadEnv } from 'dotenv';
import { Sequelize } from 'sequelize';
import { resolve } from 'node:path';

loadEnv({ path: resolve(process.cwd(), '../.env') });

function requiredEnv(name: string): string {
  const value = process.env[name];

  if (!value?.trim()) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

const databaseUrl = process.env.DATABASE_URL?.trim();
let sequelizeInstance: Sequelize;

if (databaseUrl) {
  let connectionUrl: URL;
  try {
    connectionUrl = new URL(databaseUrl);
  } catch {
    throw new Error('DATABASE_URL must be a valid PostgreSQL connection URL');
  }

  if (
    !['postgres:', 'postgresql:'].includes(connectionUrl.protocol) ||
    !connectionUrl.hostname ||
    !connectionUrl.pathname.slice(1)
  ) {
    throw new Error('DATABASE_URL must include a PostgreSQL host and database name');
  }

  connectionUrl.searchParams.delete('sslmode');

  sequelizeInstance = new Sequelize(connectionUrl.toString(), {
    dialect: 'postgres',
    dialectOptions: {
      ssl: { rejectUnauthorized: true }
    },
    logging: false
  });
} else {
  const port = Number(requiredEnv('DB_PORT'));

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('DB_PORT must be an integer between 1 and 65535');
  }

  sequelizeInstance = new Sequelize({
    dialect: 'postgres',
    host: requiredEnv('DB_HOST'),
    port,
    database: requiredEnv('DB_NAME'),
    username: requiredEnv('DB_USER'),
    password: requiredEnv('DB_PASSWORD'),
    logging: false
  });
}

export { sequelizeInstance as sequelize };
