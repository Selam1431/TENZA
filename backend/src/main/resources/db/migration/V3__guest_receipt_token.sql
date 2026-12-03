-- V3: private receipt links for guest checkout.
-- Each new order gets an unguessable token so the customer can open only their own receipt.
-- Existing orders keep a NULL token: they stay visible to the admin and nothing is deleted or rewritten.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS receipt_token VARCHAR(64);

CREATE UNIQUE INDEX IF NOT EXISTS ux_orders_receipt_token ON orders (receipt_token);
CREATE INDEX IF NOT EXISTS ix_orders_order_date_time ON orders (order_date_time);
