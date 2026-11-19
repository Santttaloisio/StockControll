import { config as loadEnv } from 'dotenv';
import { Umzug, SequelizeStorage } from 'umzug';
import { resolve } from 'node:path';

loadEnv({ path: resolve(process.cwd(), '../.env') });
if (process.env.DATABASE_URL_UNPOOLED?.trim()) {
  process.env.DATABASE_URL = process.env.DATABASE_URL_UNPOOLED.trim();
}

const { sequelize } = await import('../src/database/sequelize.js');

const migrator = new Umzug({
  migrations: { glob: 'src/database/migrations/*.ts' },
  context: sequelize,
  storage: new SequelizeStorage({ sequelize }),
  logger: console
});

try {
  await sequelize.authenticate();
  const migrations = await migrator.up();
  console.info(`Database is up to date (${migrations.length} migration(s) applied).`);
} finally {
  await sequelize.close();
}
