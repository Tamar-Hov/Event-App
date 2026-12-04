import { readFileSync, readdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import Database from "better-sqlite3";

/**
 * Legt eine frische SQLite-Testdatei an und spielt alle Migrationen ein.
 * Gibt den Pfad zurück und setzt DATABASE_URL entsprechend.
 */
export function setupTestDatabase(): string {
  const file = path.join(
    os.tmpdir(),
    `event-app-test-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.db`,
  );
  rmSync(file, { force: true });

  const migrationsDir = path.join(process.cwd(), "prisma", "migrations");
  const migrations = readdirSync(migrationsDir)
    .filter((entry) => entry !== "migration_lock.toml")
    .sort();

  const db = new Database(file);
  for (const migration of migrations) {
    const sql = readFileSync(path.join(migrationsDir, migration, "migration.sql"), "utf8");
    db.exec(sql);
  }
  db.close();

  process.env.DATABASE_URL = `file:${file}`;
  return file;
}

export function cleanupTestDatabase(file: string): void {
  rmSync(file, { force: true });
  rmSync(`${file}-journal`, { force: true });
}
