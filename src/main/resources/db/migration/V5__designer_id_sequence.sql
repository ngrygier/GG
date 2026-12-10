-- Designer module: designers.designer_id had no sequence, so new designers could not be inserted.
-- Same pattern as V2: the sequence continues after any existing ids.
CREATE SEQUENCE IF NOT EXISTS designers_designer_id_seq START WITH 1 INCREMENT BY 1;
SELECT setval('designers_designer_id_seq', COALESCE((SELECT MAX(designer_id) FROM designers), 1), EXISTS (SELECT 1 FROM designers));
