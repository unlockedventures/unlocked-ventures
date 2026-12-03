-- Additive only: solution page sidebar global (ordered Header menu parent IDs).
-- An empty table means "fallback" on the site, so no seed rows are inserted.
CREATE TABLE IF NOT EXISTS "solution_sidebar" (
  "id" serial PRIMARY KEY NOT NULL,
  "updated_at" timestamp(3) with time zone,
  "created_at" timestamp(3) with time zone
);

CREATE TABLE IF NOT EXISTS "solution_sidebar_menus" (
  "_order" integer NOT NULL,
  "_parent_id" integer NOT NULL,
  "id" varchar PRIMARY KEY NOT NULL,
  "source" varchar NOT NULL
);

DO $$ BEGIN
  ALTER TABLE "solution_sidebar_menus"
    ADD CONSTRAINT "solution_sidebar_menus_parent_id_fk"
    FOREIGN KEY ("_parent_id") REFERENCES "public"."solution_sidebar"("id")
    ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS "solution_sidebar_menus_order_idx" ON "solution_sidebar_menus" ("_order");
CREATE INDEX IF NOT EXISTS "solution_sidebar_menus_parent_id_idx" ON "solution_sidebar_menus" ("_parent_id");
