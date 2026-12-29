CREATE TABLE match_rooms (
  code TEXT PRIMARY KEY,
  queue_key TEXT,
  revision INTEGER NOT NULL DEFAULT 0,
  expires INTEGER NOT NULL,
  body TEXT NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX one_open_queue ON match_rooms(queue_key) WHERE queue_key IS NOT NULL;
--> statement-breakpoint
CREATE INDEX cleanup_rooms ON match_rooms(expires);
