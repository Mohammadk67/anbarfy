-- Phase 2: Explicit payment method on sales invoices (instant on-site settlement, credit, cheque)
ALTER TABLE sales_invoices ADD COLUMN payment_method TEXT NOT NULL DEFAULT 'credit' CHECK (payment_method IN ('instant_cash','instant_card','instant_transfer','credit','cheque'));
