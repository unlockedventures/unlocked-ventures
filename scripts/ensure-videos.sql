
DO $$ BEGIN
  CREATE TYPE enum_videos_provider AS ENUM ('youtube', 'vimeo');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "videos" (
  "id" serial PRIMARY KEY NOT NULL,
  "_order" varchar,
  "url" varchar NOT NULL,
  "title" varchar,
  "description" varchar,
  "thumbnail_id" integer,
  "published" boolean DEFAULT true,
  "provider" enum_videos_provider,
  "video_id" varchar,
  "thumbnail_url" varchar,
  "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
);

DO $$ BEGIN
  ALTER TABLE "videos"
    ADD CONSTRAINT "videos_thumbnail_id_media_id_fk"
    FOREIGN KEY ("thumbnail_id") REFERENCES "public"."media"("id")
    ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Drag-and-drop order (Payload orderable). Also added to tables created by an earlier draft.
ALTER TABLE "videos" ADD COLUMN IF NOT EXISTS "_order" varchar;
CREATE INDEX IF NOT EXISTS "videos__order_idx" ON "videos" USING btree ("_order");
CREATE INDEX IF NOT EXISTS "videos_thumbnail_idx" ON "videos" USING btree ("thumbnail_id");
CREATE INDEX IF NOT EXISTS "videos_updated_at_idx" ON "videos" USING btree ("updated_at");
CREATE INDEX IF NOT EXISTS "videos_created_at_idx" ON "videos" USING btree ("created_at");

-- Payload document locks reference every collection; new nullable column only.
ALTER TABLE payload_locked_documents_rels ADD COLUMN IF NOT EXISTS videos_id integer;
CREATE INDEX IF NOT EXISTS payload_locked_documents_rels_videos_id_idx
  ON payload_locked_documents_rels USING btree (videos_id);
DO $$ BEGIN
  ALTER TABLE payload_locked_documents_rels
    ADD CONSTRAINT payload_locked_documents_rels_videos_fk
    FOREIGN KEY (videos_id) REFERENCES videos(id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "youtube_page" (
  "id" serial PRIMARY KEY NOT NULL,
  "meta_title" varchar,
  "meta_description" varchar,
  "home_label" varchar DEFAULT 'Home',
  "home_href" varchar DEFAULT '/',
  "current_label" varchar DEFAULT 'YouTube',
  "title" varchar DEFAULT 'Videos',
  "description" varchar DEFAULT 'Talks, interviews and insights from the Unlocked Ventures team.',
  "play_label" varchar DEFAULT 'Play video',
  "close_label" varchar DEFAULT 'Close video',
  "see_more_label" varchar DEFAULT 'See more',
  "empty_label" varchar DEFAULT 'No videos yet.',
  "updated_at" timestamp(3) with time zone,
  "created_at" timestamp(3) with time zone
);
