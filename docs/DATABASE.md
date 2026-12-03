# Database

PostgreSQL 17. Tables: `orders` and `order_items`, plus Flyway's `flyway_schema_history`.

## Migrations (Flyway)

The schema used to be created by Hibernate (`ddl-auto=update`). It is now owned by Flyway, and Hibernate only checks it (`ddl-auto=validate`).

| Version | File | What it does |
|---|---|---|
| 1 | `V1__baseline_orders.sql` | The existing tables exactly as Hibernate created them, with `CREATE TABLE IF NOT EXISTS`. |
| 2 | `V2__sales_tax_and_idempotency.sql` | Adds `subtotal`, `tax_rate`, `tax_amount` and `idempotency_key` to `orders`; a unique index on the key; an index on `order_items.order_id`. |

**Existing databases keep their orders.** With `baseline-on-migrate=true` and `baseline-version=1`, Flyway marks an existing database as version 1 without running V1, then applies V2. V2 backfills old orders with `subtotal = total_price`, `tax_rate = 0`, `tax_amount = 0`, which is what was charged at the time, and their receipts still print correctly. This path is covered by `LegacyOrderMigrationTest`.

A fresh database runs V1 then V2.

## Money

All amounts are `numeric(10,2)` and `BigDecimal` in Java; the tax rate is `numeric(6,4)`. Tax is rounded half-up to the cent.

## Duplicate orders

`orders.idempotency_key` is unique. `CheckoutService` looks the key up first and, if two requests race, catches the unique-constraint violation and returns the order that won. Orders without a key (older clients) are still accepted.

## pgAdmin

In the development compose: http://localhost:5050, signing in with `PGADMIN_EMAIL` and `PGADMIN_PASSWORD`. Add a server with host `database`, port 5432 and your `DB_USER`/`DB_PASSWORD`.
