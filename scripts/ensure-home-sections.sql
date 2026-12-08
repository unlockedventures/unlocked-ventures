-- Additive only: homepage section order global (Payload array with drag-and-drop rows).
-- An empty table means "default order" on the site, so no seed rows are inserted.
DO $$ BEGIN
  CREATE TYPE enum_home_sections_sections_section AS ENUM (
    'trusted-by', 'strategic-advisory', 'digital-engineering', 'success-stories',
    'awards', 'recent-podcast', 'latest-news', 'locations'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "home_sections" (
  "id" serial PRIMARY KEY NOT NULL,
  "updated_at" timestamp(3) with time zone,
  "created_at" timestamp(3) with time zone
);

CREATE TABLE IF NOT EXISTS "home_sections_sections" (
  "_order" integer NOT NULL,
  "_parent_id" integer NOT NULL,
  "id" varchar PRIMARY KEY NOT NULL,
  "section" enum_home_sections_sections_section,
  "enabled" boolean DEFAULT true
);

DO $$ BEGIN
  ALTER TABLE "home_sections_sections"
    ADD CONSTRAINT "home_sections_sections_parent_id_fk"
    FOREIGN KEY ("_parent_id") REFERENCES "public"."home_sections"("id")
    ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS "home_sections_sections_order_idx" ON "home_sections_sections" ("_order");
CREATE INDEX IF NOT EXISTS "home_sections_sections_parent_id_idx" ON "home_sections_sections" ("_parent_id");
