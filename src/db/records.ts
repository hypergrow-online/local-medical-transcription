import type { SQLiteDatabase } from 'expo-sqlite';
import type { MedicalRecord, MedicalRecordWithPatient, MedicalSectionKey } from '@/types';

type CreateRecordInput = {
  patient_id: number;
  transcripcion_cruda: string;
  duracion_audio: number;
};

type StructuredData = Partial<Record<MedicalSectionKey, string | null>>;

export const recordService = {
  async getAllForPatient(db: SQLiteDatabase, patientId: number): Promise<MedicalRecord[]> {
    return db.getAllAsync<MedicalRecord>(
      'SELECT * FROM medical_records WHERE patient_id = ? ORDER BY created_at DESC',
      [patientId]
    );
  },

  async getRecent(db: SQLiteDatabase, limit: number = 20): Promise<MedicalRecordWithPatient[]> {
    return db.getAllAsync<MedicalRecordWithPatient>(
      `SELECT mr.*, p.nombre as patient_nombre
       FROM medical_records mr
       JOIN patients p ON mr.patient_id = p.id
       ORDER BY mr.created_at DESC
       LIMIT ?`,
      [limit]
    );
  },

  async getById(db: SQLiteDatabase, id: number): Promise<MedicalRecord | null> {
    return db.getFirstAsync<MedicalRecord>(
      'SELECT * FROM medical_records WHERE id = ?',
      [id]
    );
  },

  async create(db: SQLiteDatabase, input: CreateRecordInput): Promise<number> {
    const result = await db.runAsync(
      `INSERT INTO medical_records (patient_id, transcripcion_cruda, duracion_audio)
       VALUES (?, ?, ?)`,
      [input.patient_id, input.transcripcion_cruda, input.duracion_audio]
    );
    return result.lastInsertRowId;
  },

  async updateStructuredData(db: SQLiteDatabase, id: number, data: StructuredData): Promise<void> {
    const fields: string[] = [];
    const values: (string | number | null)[] = [];
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        fields.push(`${key} = ?`);
        values.push(value as string | null);
      }
    }
    fields.push('llm_procesado = 1');
    fields.push("updated_at = datetime('now')");
    values.push(id);
    await db.runAsync(
      `UPDATE medical_records SET ${fields.join(', ')} WHERE id = ?`,
      values
    );
  },

  async delete(db: SQLiteDatabase, id: number): Promise<void> {
    await db.runAsync('DELETE FROM medical_records WHERE id = ?', [id]);
  },
};
