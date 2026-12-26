CREATE TABLE IF NOT EXISTS enquiries (
 id INTEGER PRIMARY KEY,
 created_at INTEGER NOT NULL DEFAULT (unixepoch()),
 product TEXT NOT NULL CHECK(length(product) BETWEEN 1 AND 120),
 name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 100),
 email TEXT NOT NULL COLLATE NOCASE CHECK(length(email) BETWEEN 3 AND 254),
 message TEXT NOT NULL DEFAULT '' CHECK(length(message)<=1500)
);
CREATE INDEX IF NOT EXISTS enquiries_recent ON enquiries(created_at);
CREATE INDEX IF NOT EXISTS enquiries_sender ON enquiries(email,created_at);
