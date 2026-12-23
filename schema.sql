PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS members(space TEXT, name TEXT, nick TEXT NOT NULL, pref TEXT, PRIMARY KEY(space,name));
CREATE TABLE IF NOT EXISTS games(space TEXT, id TEXT, created INTEGER NOT NULL, duration INTEGER, mode TEXT, side INTEGER, win INTEGER, source TEXT, timeline TEXT, PRIMARY KEY(space,id));
CREATE INDEX IF NOT EXISTS history ON games(space,created DESC);
CREATE TABLE IF NOT EXISTS seats(space TEXT,id TEXT,pid INTEGER,team INTEGER,name TEXT,tracked INTEGER,pos TEXT,champ INTEGER,stats TEXT,PRIMARY KEY(space,id,pid),FOREIGN KEY(space,id) REFERENCES games(space,id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS settings(space TEXT PRIMARY KEY, config TEXT);
