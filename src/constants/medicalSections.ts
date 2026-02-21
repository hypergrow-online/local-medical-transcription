import type { MedicalSection } from '@/types';

export const MEDICAL_SECTIONS: MedicalSection[] = [
  { key: 'motivo_consulta', label: 'Motivo de Consulta', icon: 'help-circle-outline' },
  { key: 'enfermedad_actual', label: 'Enfermedad Actual', icon: 'pulse-outline' },
  { key: 'antecedentes_personales', label: 'Antecedentes Personales', icon: 'person-outline' },
  { key: 'antecedentes_familiares', label: 'Antecedentes Familiares', icon: 'people-outline' },
  { key: 'examen_fisico', label: 'Examen Fisico', icon: 'body-outline' },
  { key: 'diagnostico', label: 'Diagnostico', icon: 'medkit-outline' },
  { key: 'plan_tratamiento', label: 'Plan de Tratamiento', icon: 'clipboard-outline' },
  { key: 'indicaciones', label: 'Indicaciones', icon: 'document-text-outline' },
];
