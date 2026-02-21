export interface Patient {
  id: number;
  nombre: string;
  cedula: string;
  fecha_nacimiento: string;
  sexo: 'M' | 'F';
  telefono: string | null;
  created_at: string;
  updated_at: string;
}

export interface MedicalRecord {
  id: number;
  patient_id: number;
  transcripcion_cruda: string;
  texto_estructurado: string | null;
  // Columnas legacy (migración v1) - se mantienen por compatibilidad
  motivo_consulta: string | null;
  enfermedad_actual: string | null;
  antecedentes_personales: string | null;
  antecedentes_familiares: string | null;
  examen_fisico: string | null;
  diagnostico: string | null;
  plan_tratamiento: string | null;
  indicaciones: string | null;
  duracion_audio: number;
  llm_procesado: number; // 0 | 1 (SQLite no tiene boolean)
  created_at: string;
  updated_at: string;
}

export interface MedicalRecordWithPatient extends MedicalRecord {
  patient_nombre: string;
}

export type MedicalSectionKey =
  | 'motivo_consulta'
  | 'enfermedad_actual'
  | 'antecedentes_personales'
  | 'antecedentes_familiares'
  | 'examen_fisico'
  | 'diagnostico'
  | 'plan_tratamiento'
  | 'indicaciones';

export interface MedicalSection {
  key: MedicalSectionKey;
  label: string;
  icon: string;
}
