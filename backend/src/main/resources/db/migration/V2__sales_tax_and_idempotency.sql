-- V2: sales tax and duplicate-checkout protection.
-- Existing orders were placed before tax existed: their subtotal is their total and their tax is 0,
-- so every old order and receipt reads exactly as it did before. Nothing is deleted.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS subtotal        NUMERIC(12, 2);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS tax_rate        NUMERIC(6, 4);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS tax_amount      NUMERIC(12, 2);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(64);

UPDATE orders SET subtotal = total_price WHERE subtotal IS NULL;
UPDATE orders SET tax_rate = 0 WHERE tax_rate IS NULL;
UPDATE orders SET tax_amount = 0 WHERE tax_amount IS NULL;

ALTER TABLE orders ALTER COLUMN subtotal SET NOT NULL;
ALTER TABLE orders ALTER COLUMN tax_rate SET NOT NULL;
ALTER TABLE orders ALTER COLUMN tax_amount SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS ux_orders_idempotency_key ON orders (idempotency_key);
CREATE INDEX IF NOT EXISTS ix_order_items_order_id ON order_items (order_id);
