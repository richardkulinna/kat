-- Apply once to databases initialized before the account contact and grants update.
ALTER TABLE kulinna_accounts ADD COLUMN email TEXT CHECK (email IS NULL OR length(email) BETWEEN 3 AND 254);
ALTER TABLE kulinna_accounts ADD COLUMN artistic_tools INTEGER NOT NULL DEFAULT 7 CHECK (artistic_tools BETWEEN 0 AND 7);
ALTER TABLE kulinna_accounts ADD COLUMN managed_reference_ai INTEGER NOT NULL DEFAULT 0 CHECK (managed_reference_ai IN (0, 1));
