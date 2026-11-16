import type { MigrationFn } from 'umzug';
import type { Sequelize } from 'sequelize';

export const up: MigrationFn<Sequelize> = async ({ context: sequelize }) => {
  await sequelize.query(`
    ALTER TABLE stores
    ADD COLUMN low_stock_threshold INTEGER NOT NULL DEFAULT 0,
    ADD CONSTRAINT stores_low_stock_threshold_nonnegative CHECK (low_stock_threshold >= 0)
  `);
};

export const down: MigrationFn<Sequelize> = async ({ context: sequelize }) => {
  await sequelize.query(`
    ALTER TABLE stores
    DROP CONSTRAINT stores_low_stock_threshold_nonnegative,
    DROP COLUMN low_stock_threshold
  `);
};
