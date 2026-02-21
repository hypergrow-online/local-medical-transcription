import type { SQLiteDatabase } from 'expo-sqlite';
import type { Patient } from '@/types';

type CreatePatientInput = {
  nombre: string;
  cedula: string;
  fecha_nacimiento: string;
  sexo: 'M' | 'F';
  telefono?: string | null;
};

export const patientService = {
  async getAll(db: SQLiteDatabase): Promise<Patient[]> {
    return db.getAllAsync<Patient>(
      'SELECT * FROM patients ORDER BY nombre ASC'
    );
  },

  async getById(db: SQLiteDatabase, id: number): Promise<Patient | null> {
    return db.getFirstAsync<Patient>(
      'SELECT * FROM patients WHERE id = ?',
      [id]
    );
  },

  async search(db: SQLiteDatabase, query: string): Promise<Patient[]> {
    const pattern = `%${query}%`;
    return db.getAllAsync<Patient>(
      'SELECT * FROM patients WHERE nombre LIKE ? OR cedula LIKE ? ORDER BY nombre ASC',
      [pattern, pattern]
    );
  },

  async create(db: SQLiteDatabase, input: CreatePatientInput): Promise<number> {
    const result = await db.runAsync(
      `INSERT INTO patients (nombre, cedula, fecha_nacimiento, sexo, telefono)
       VALUES (?, ?, ?, ?, ?)`,
      [input.nombre, input.cedula, input.fecha_nacimiento, input.sexo, input.telefono ?? null]
    );
    return result.lastInsertRowId;
  },

  async update(db: SQLiteDatabase, id: number, input: Partial<CreatePatientInput>): Promise<void> {
    const fields: string[] = [];
    const values: (string | number | null)[] = [];
    for (const [key, value] of Object.entries(input)) {
      if (value !== undefined) {
        fields.push(`${key} = ?`);
        values.push(value as string | number | null);
      }
    }
    if (fields.length === 0) return;
    fields.push("updated_at = datetime('now')");
    values.push(id);
    await db.runAsync(
      `UPDATE patients SET ${fields.join(', ')} WHERE id = ?`,
      values
    );
  },

  async delete(db: SQLiteDatabase, id: number): Promise<void> {
    await db.runAsync('DELETE FROM patients WHERE id = ?', [id]);
  },
};
