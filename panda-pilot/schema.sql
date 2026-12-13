CREATE TABLE IF NOT EXISTS grants (
 id TEXT PRIMARY KEY,
 code_hash TEXT UNIQUE,
 code_expires INTEGER NOT NULL,
 access_expires INTEGER NOT NULL,
 session_hash TEXT UNIQUE,
 session_expires INTEGER,
 revoked INTEGER NOT NULL DEFAULT 0 CHECK (revoked IN (0,1))
);
