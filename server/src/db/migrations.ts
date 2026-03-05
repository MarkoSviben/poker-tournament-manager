import db from './database';

export function runMigrations() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS blind_structures (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (admin_id) REFERENCES admins(id)
    );

    CREATE TABLE IF NOT EXISTS blind_levels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      structure_id INTEGER NOT NULL,
      level_order INTEGER NOT NULL,
      small_blind INTEGER NOT NULL,
      big_blind INTEGER NOT NULL,
      ante INTEGER NOT NULL DEFAULT 0,
      duration_minutes INTEGER NOT NULL,
      is_break INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (structure_id) REFERENCES blind_structures(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS players (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (admin_id) REFERENCES admins(id)
    );

    CREATE TABLE IF NOT EXISTS tournaments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'registration',
      gtd INTEGER NOT NULL DEFAULT 0,
      rake_percent REAL NOT NULL DEFAULT 0,
      buyin_amount INTEGER NOT NULL,
      starting_chips INTEGER NOT NULL,
      rebuy_enabled INTEGER NOT NULL DEFAULT 0,
      rebuy_cost INTEGER NOT NULL DEFAULT 0,
      rebuy_chips INTEGER NOT NULL DEFAULT 0,
      addon_enabled INTEGER NOT NULL DEFAULT 0,
      addon_cost INTEGER NOT NULL DEFAULT 0,
      addon_chips INTEGER NOT NULL DEFAULT 0,
      blind_structure_id INTEGER NOT NULL,
      auto_seating INTEGER NOT NULL DEFAULT 1,
      current_level INTEGER NOT NULL DEFAULT 1,
      level_started_at TEXT,
      elapsed_seconds_before_current INTEGER NOT NULL DEFAULT 0,
      level_elapsed_on_pause INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      started_at TEXT,
      finished_at TEXT,
      FOREIGN KEY (admin_id) REFERENCES admins(id),
      FOREIGN KEY (blind_structure_id) REFERENCES blind_structures(id)
    );

    CREATE TABLE IF NOT EXISTS tournament_tables (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tournament_id INTEGER NOT NULL,
      table_number INTEGER NOT NULL,
      FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS tournament_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tournament_id INTEGER NOT NULL,
      player_id INTEGER NOT NULL,
      table_id INTEGER,
      seat_number INTEGER,
      status TEXT NOT NULL DEFAULT 'active',
      eliminated_at TEXT,
      eliminated_position INTEGER,
      registered_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (tournament_id) REFERENCES tournaments(id),
      FOREIGN KEY (player_id) REFERENCES players(id),
      FOREIGN KEY (table_id) REFERENCES tournament_tables(id)
    );

    CREATE TABLE IF NOT EXISTS rebuys (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tournament_id INTEGER NOT NULL,
      entry_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (tournament_id) REFERENCES tournaments(id),
      FOREIGN KEY (entry_id) REFERENCES tournament_entries(id)
    );

    CREATE TABLE IF NOT EXISTS addons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tournament_id INTEGER NOT NULL,
      entry_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (tournament_id) REFERENCES tournaments(id),
      FOREIGN KEY (entry_id) REFERENCES tournament_entries(id)
    );

    CREATE TABLE IF NOT EXISTS payout_structures (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tournament_id INTEGER NOT NULL,
      position INTEGER NOT NULL,
      percentage REAL NOT NULL,
      FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tournament_id INTEGER NOT NULL,
      entry_id INTEGER NOT NULL,
      ticket_type TEXT NOT NULL,
      ticket_number INTEGER NOT NULL DEFAULT 0,
      amount INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (tournament_id) REFERENCES tournaments(id),
      FOREIGN KEY (entry_id) REFERENCES tournament_entries(id)
    );
  `);

  // Migration: add ticket_number column if missing
  try {
    db.prepare("SELECT ticket_number FROM tickets LIMIT 0").get();
  } catch {
    db.exec("ALTER TABLE tickets ADD COLUMN ticket_number INTEGER NOT NULL DEFAULT 0");
  }

  // Migration: add level_elapsed_on_pause column if missing
  try {
    db.prepare("SELECT level_elapsed_on_pause FROM tournaments LIMIT 0").get();
  } catch {
    db.exec("ALTER TABLE tournaments ADD COLUMN level_elapsed_on_pause INTEGER NOT NULL DEFAULT 0");
  }

  // Migration: add admin_id to players if missing
  try {
    db.prepare("SELECT admin_id FROM players LIMIT 0").get();
  } catch {
    db.exec("ALTER TABLE players ADD COLUMN admin_id INTEGER NOT NULL DEFAULT 1");
  }

  // Migration: add email column if missing (old schema didn't have it)
  try {
    db.prepare("SELECT email FROM admins LIMIT 0").get();
  } catch {
    db.exec("ALTER TABLE admins ADD COLUMN email TEXT");
    db.exec("UPDATE admins SET email = username || '@local' WHERE email IS NULL");
  }

  // Ensure super admin marko1701 exists
  const existing = db.prepare('SELECT id FROM admins WHERE username = ?').get('marko1701');
  if (!existing) {
    const bcrypt = require('bcryptjs');
    const hash = bcrypt.hashSync('Admin3451', 10);
    db.prepare('INSERT INTO admins (email, username, password_hash, display_name) VALUES (?, ?, ?, ?)')
      .run('marko@poker.local', 'marko1701', hash, 'Marko');
    console.log('Super admin created: username=marko1701');
  }

  // Seed "Turbo" blind structure template for super admin
  const superAdmin = db.prepare('SELECT id FROM admins WHERE username = ?').get('marko1701') as any;
  if (superAdmin) {
    const existingTurbo = db.prepare('SELECT id FROM blind_structures WHERE admin_id = ? AND name = ?').get(superAdmin.id, 'Turbo');
    if (!existingTurbo) {
      const result = db.prepare('INSERT INTO blind_structures (admin_id, name) VALUES (?, ?)').run(superAdmin.id, 'Turbo');
      const structureId = result.lastInsertRowid;
      const turboLevels = [
        { order: 1,  sb: 25,    bb: 50,     ante: 0,    duration: 10, isBreak: 0 },
        { order: 2,  sb: 50,    bb: 100,    ante: 0,    duration: 10, isBreak: 0 },
        { order: 3,  sb: 75,    bb: 150,    ante: 0,    duration: 10, isBreak: 0 },
        { order: 4,  sb: 100,   bb: 200,    ante: 25,   duration: 10, isBreak: 0 },
        { order: 5,  sb: 150,   bb: 300,    ante: 25,   duration: 10, isBreak: 0 },
        { order: 6,  sb: 200,   bb: 400,    ante: 50,   duration: 10, isBreak: 0 },
        { order: 7,  sb: 0,     bb: 0,      ante: 0,    duration: 10, isBreak: 1 }, // Break
        { order: 8,  sb: 300,   bb: 600,    ante: 75,   duration: 10, isBreak: 0 },
        { order: 9,  sb: 400,   bb: 800,    ante: 100,  duration: 10, isBreak: 0 },
        { order: 10, sb: 500,   bb: 1000,   ante: 100,  duration: 10, isBreak: 0 },
        { order: 11, sb: 700,   bb: 1400,   ante: 200,  duration: 10, isBreak: 0 },
        { order: 12, sb: 1000,  bb: 2000,   ante: 200,  duration: 10, isBreak: 0 },
        { order: 13, sb: 0,     bb: 0,      ante: 0,    duration: 10, isBreak: 1 }, // Break
        { order: 14, sb: 1500,  bb: 3000,   ante: 300,  duration: 10, isBreak: 0 },
        { order: 15, sb: 2000,  bb: 4000,   ante: 500,  duration: 10, isBreak: 0 },
        { order: 16, sb: 3000,  bb: 6000,   ante: 500,  duration: 10, isBreak: 0 },
        { order: 17, sb: 4000,  bb: 8000,   ante: 1000, duration: 10, isBreak: 0 },
        { order: 18, sb: 5000,  bb: 10000,  ante: 1000, duration: 10, isBreak: 0 },
      ];
      const insertLevel = db.prepare('INSERT INTO blind_levels (structure_id, level_order, small_blind, big_blind, ante, duration_minutes, is_break) VALUES (?, ?, ?, ?, ?, ?, ?)');
      for (const l of turboLevels) {
        insertLevel.run(structureId, l.order, l.sb, l.bb, l.ante, l.duration, l.isBreak);
      }
      console.log('Turbo blind structure template created');
    }
  }
}
