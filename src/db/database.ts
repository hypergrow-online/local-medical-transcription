import type { SQLiteDatabase } from 'expo-sqlite';

export async function initializeDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`PRAGMA journal_mode = 'wal'`);
  await db.execAsync(`PRAGMA foreign_keys = ON`);

  const result = await db.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version'
  );
  const currentVersion = result?.user_version ?? 0;

  if (currentVersion < 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS patients (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        cedula TEXT NOT NULL UNIQUE,
        fecha_nacimiento TEXT NOT NULL,
        sexo TEXT NOT NULL CHECK (sexo IN ('M', 'F')),
        telefono TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS medical_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        patient_id INTEGER NOT NULL,
        transcripcion_cruda TEXT NOT NULL DEFAULT '',
        motivo_consulta TEXT,
        enfermedad_actual TEXT,
        antecedentes_personales TEXT,
        antecedentes_familiares TEXT,
        examen_fisico TEXT,
        diagnostico TEXT,
        plan_tratamiento TEXT,
        indicaciones TEXT,
        duracion_audio INTEGER NOT NULL DEFAULT 0,
        llm_procesado INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_records_patient
        ON medical_records(patient_id);
      CREATE INDEX IF NOT EXISTS idx_records_created
        ON medical_records(created_at DESC);
    `);
    await db.execAsync('PRAGMA user_version = 1');
  }

  if (currentVersion < 2) {
    // Migrar a texto narrativo: una sola columna para el texto estructurado por IA
    await db.execAsync(`
      ALTER TABLE medical_records ADD COLUMN texto_estructurado TEXT;
    `);
    await db.execAsync('PRAGMA user_version = 2');
  }
}
