
DO $$ BEGIN
  CREATE TYPE enum_linkedin_posts_kind AS ENUM ('written', 'embed');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE enum_linkedin_posts_attachment AS ENUM ('none', 'images', 'article');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "linkedin_posts" (
  "id" serial PRIMARY KEY NOT NULL,
  "kind" enum_linkedin_posts_kind DEFAULT 'written' NOT NULL,
  "text" varchar,
  "attachment" enum_linkedin_posts_attachment DEFAULT 'none',
  "article_url" varchar,
  "article_title" varchar,
  "article_description" varchar,
  "article_image_id" integer,
  "linkedin_url" varchar,
  "title" varchar,
  "posted_at" timestamp(3) with time zone,
  "published" boolean DEFAULT true,
  "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
);

DO $$ BEGIN
  ALTER TABLE "linkedin_posts"
    ADD CONSTRAINT "linkedin_posts_article_image_id_media_id_fk"
    FOREIGN KEY ("article_image_id") REFERENCES "public"."media"("id")
    ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS "linkedin_posts_article_image_idx" ON "linkedin_posts" USING btree ("article_image_id");
CREATE INDEX IF NOT EXISTS "linkedin_posts_posted_at_idx" ON "linkedin_posts" USING btree ("posted_at");
CREATE INDEX IF NOT EXISTS "linkedin_posts_updated_at_idx" ON "linkedin_posts" USING btree ("updated_at");
CREATE INDEX IF NOT EXISTS "linkedin_posts_created_at_idx" ON "linkedin_posts" USING btree ("created_at");

CREATE TABLE IF NOT EXISTS "linkedin_posts_rels" (
  "id" serial PRIMARY KEY NOT NULL,
  "order" integer,
  "parent_id" integer NOT NULL,
  "path" varchar NOT NULL,
  "media_id" integer
);

DO $$ BEGIN
  ALTER TABLE "linkedin_posts_rels"
    ADD CONSTRAINT "linkedin_posts_rels_parent_fk"
    FOREIGN KEY ("parent_id") REFERENCES "public"."linkedin_posts"("id")
    ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "linkedin_posts_rels"
    ADD CONSTRAINT "linkedin_posts_rels_media_fk"
    FOREIGN KEY ("media_id") REFERENCES "public"."media"("id")
    ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS "linkedin_posts_rels_order_idx" ON "linkedin_posts_rels" USING btree ("order");
CREATE INDEX IF NOT EXISTS "linkedin_posts_rels_parent_idx" ON "linkedin_posts_rels" USING btree ("parent_id");
CREATE INDEX IF NOT EXISTS "linkedin_posts_rels_path_idx" ON "linkedin_posts_rels" USING btree ("path");
CREATE INDEX IF NOT EXISTS "linkedin_posts_rels_media_id_idx" ON "linkedin_posts_rels" USING btree ("media_id");

-- Payload document locks reference every collection; new nullable column only.
ALTER TABLE payload_locked_documents_rels ADD COLUMN IF NOT EXISTS linkedin_posts_id integer;
CREATE INDEX IF NOT EXISTS payload_locked_documents_rels_linkedin_posts_id_idx
  ON payload_locked_documents_rels USING btree (linkedin_posts_id);
DO $$ BEGIN
  ALTER TABLE payload_locked_documents_rels
    ADD CONSTRAINT payload_locked_documents_rels_linkedin_posts_fk
    FOREIGN KEY (linkedin_posts_id) REFERENCES linkedin_posts(id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "linkedin_page" (
  "id" serial PRIMARY KEY NOT NULL,
  "meta_title" varchar,
  "meta_description" varchar,
  "home_label" varchar DEFAULT 'Home',
  "home_href" varchar DEFAULT '/',
  "current_label" varchar DEFAULT 'LinkedIn',
  "title" varchar DEFAULT 'LinkedIn',
  "description" varchar DEFAULT 'News, ideas and updates from the Unlocked Ventures team.',
  "author_label" varchar DEFAULT 'Unlocked Ventures',
  "read_more_label" varchar DEFAULT 'Read more',
  "read_less_label" varchar DEFAULT 'Show less',
  "view_label" varchar DEFAULT 'View on LinkedIn',
  "see_more_label" varchar DEFAULT 'See more',
  "empty_label" varchar DEFAULT 'No posts yet.',
  "updated_at" timestamp(3) with time zone,
  "created_at" timestamp(3) with time zone
);

CREATE TABLE IF NOT EXISTS "linkedin_accounts" (
  "id" serial PRIMARY KEY NOT NULL,
  "name" varchar NOT NULL,
  "owner_id" integer,
  "expires_at" timestamp(3) with time zone NOT NULL,
  "member_id" varchar NOT NULL,
  "access_token" varchar NOT NULL,
  "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
);

DO $$ BEGIN
  ALTER TABLE "linkedin_accounts"
    ADD CONSTRAINT "linkedin_accounts_owner_id_users_id_fk"
    FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id")
    ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS "linkedin_accounts_owner_idx" ON "linkedin_accounts" USING btree ("owner_id");
CREATE UNIQUE INDEX IF NOT EXISTS "linkedin_accounts_member_id_idx" ON "linkedin_accounts" USING btree ("member_id");
CREATE INDEX IF NOT EXISTS "linkedin_accounts_updated_at_idx" ON "linkedin_accounts" USING btree ("updated_at");
CREATE INDEX IF NOT EXISTS "linkedin_accounts_created_at_idx" ON "linkedin_accounts" USING btree ("created_at");

DO $$ BEGIN
  CREATE TYPE enum_linkedin_deliveries_visibility AS ENUM ('PUBLIC', 'CONNECTIONS');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE enum_linkedin_deliveries_status AS ENUM ('sending', 'published', 'failed', 'check');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "linkedin_deliveries" (
  "id" serial PRIMARY KEY NOT NULL,
  "key" varchar NOT NULL,
  "post_id" integer,
  "member_id" varchar NOT NULL,
  "account_name" varchar NOT NULL,
  "attempt" numeric NOT NULL,
  "visibility" enum_linkedin_deliveries_visibility NOT NULL,
  "status" enum_linkedin_deliveries_status NOT NULL,
  "urn" varchar,
  "error" varchar,
  "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
);

DO $$ BEGIN
  ALTER TABLE "linkedin_deliveries"
    ADD CONSTRAINT "linkedin_deliveries_post_id_linkedin_posts_id_fk"
    FOREIGN KEY ("post_id") REFERENCES "public"."linkedin_posts"("id")
    ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS "linkedin_deliveries_key_idx" ON "linkedin_deliveries" USING btree ("key");
CREATE INDEX IF NOT EXISTS "linkedin_deliveries_post_idx" ON "linkedin_deliveries" USING btree ("post_id");
CREATE INDEX IF NOT EXISTS "linkedin_deliveries_updated_at_idx" ON "linkedin_deliveries" USING btree ("updated_at");
CREATE INDEX IF NOT EXISTS "linkedin_deliveries_created_at_idx" ON "linkedin_deliveries" USING btree ("created_at");
