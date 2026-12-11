-- Apply once to databases initialized before the app-specific grants update.
ALTER TABLE kulinna_accounts ADD COLUMN toolkit_apps INTEGER NOT NULL DEFAULT 511 CHECK (toolkit_apps BETWEEN 0 AND 511);
ALTER TABLE kulinna_accounts ADD COLUMN watermark_free INTEGER NOT NULL DEFAULT 1 CHECK (watermark_free IN (0, 1));
-- Keep the existing central-search entitlement for the owner when upgrading.
UPDATE kulinna_accounts SET managed_reference_ai=1 WHERE role='owner' AND (products & 1)=1;
