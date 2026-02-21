import { View, Text, ScrollView, Pressable, StyleSheet, Alert, Share } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { recordService } from '@/db/records';
import { patientService } from '@/db/patients';
import { useLlamaContext } from '@/features/llm/LlamaProvider';
import { useStructureTranscription } from '@/features/llm/useLlama';
import { MedicalRecordView } from '@/components/MedicalRecordView';
import { LoadingOverlay } from '@/components/ui/LoadingOverlay';
import type { MedicalRecord, Patient } from '@/types';

export default function RecordDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const llama = useLlamaContext();
  const structurer = useStructureTranscription();
  const [record, setRecord] = useState<MedicalRecord | null>(null);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRecord();
  }, [id]);

  async function loadRecord() {
    if (!id) return;
    setLoading(true);
    const rec = await recordService.getById(db, Number(id));
    if (rec) {
      setRecord(rec);
      const pat = await patientService.getById(db, rec.patient_id);
      setPatient(pat);
    }
    setLoading(false);
  }

  async function handleStructure() {
    if (!record) return;

    const modelLoaded = llama.isReady || await llama.loadModel();
    if (!modelLoaded) {
      Alert.alert('Modelo no disponible', 'Descargue el modelo LLM en Ajustes primero.');
      return;
    }

    const result = await structurer.structureTranscription(record.transcripcion_cruda);
    if (result) {
      await recordService.updateStructuredText(db, record.id, result);
      await loadRecord();
    }
  }

  function formatForWhatsApp(text: string): string {
    return text.replace(/^([A-ZÁÉÍÓÚa-záéíóú][A-ZÁÉÍÓÚa-záéíóúñÑ /]+:)\s*$/gm, '*$1*');
  }

  async function handleShare() {
    if (!record) return;
    const raw = record.texto_estructurado || record.transcripcion_cruda;
    const lines: string[] = [];
    lines.push('*HISTORIA MEDICA*');
    if (patient) {
      lines.push(`*Paciente:* ${patient.nombre}`);
      if (patient.cedula) lines.push(`*Cedula:* ${patient.cedula}`);
    }
    lines.push('');
    lines.push(formatForWhatsApp(raw));
    try {
      await Share.share({ message: lines.join('\n').trim() });
    } catch {
      Alert.alert('Error', 'No se pudo compartir.');
    }
  }

  if (loading || !record) {
    return (
      <View style={styles.center}>
        <LoadingOverlay visible={loading} message="Cargando historia..." />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* Paciente */}
      {patient && (
        <View style={styles.patientCard}>
          <Ionicons name="person-circle-outline" size={40} color="#2563eb" />
          <View style={styles.patientInfo}>
            <Text style={styles.patientName}>{patient.nombre}</Text>
            <Text style={styles.patientDetail}>
              CI: {patient.cedula} | {patient.sexo === 'M' ? 'Masculino' : 'Femenino'}
            </Text>
          </View>
        </View>
      )}

      {/* Transcripcion cruda */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Transcripcion Original</Text>
        <Text style={styles.transcriptionText}>
          {record.transcripcion_cruda || 'Sin transcripcion'}
        </Text>
        <Text style={styles.durationText}>
          Duracion: {Math.floor(record.duracion_audio / 60)}:{(record.duracion_audio % 60).toString().padStart(2, '0')}
        </Text>
      </View>

      {/* Boton estructurar */}
      {!record.llm_procesado && (
        <Pressable
          style={styles.structureBtn}
          onPress={handleStructure}
          disabled={structurer.state === 'processing'}
        >
          <Ionicons name="sparkles-outline" size={20} color="#fff" />
          <Text style={styles.structureBtnText}>
            {structurer.state === 'processing' ? 'Procesando...' : 'Estructurar con IA'}
          </Text>
        </Pressable>
      )}

      {/* Historia clinica */}
      <View style={styles.structuredSection}>
        <Text style={styles.sectionLabel}>Historia Clinica</Text>
        <MedicalRecordView
          text={record.texto_estructurado}
          streamingText={structurer.streamingText}
          isProcessing={structurer.state === 'processing'}
        />
      </View>

      {/* Compartir */}
      {(record.texto_estructurado || record.transcripcion_cruda) && (
        <Pressable style={styles.shareBtn} onPress={handleShare}>
          <Ionicons name="share-social-outline" size={20} color="#2563eb" />
          <Text style={styles.shareBtnText}>Compartir / Copiar</Text>
        </Pressable>
      )}

      {structurer.error && (
        <Text style={styles.errorText}>{structurer.error}</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  patientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 12,
  },
  patientInfo: { flex: 1 },
  patientName: { fontSize: 18, fontWeight: '600', color: '#1e293b' },
  patientDetail: { fontSize: 14, color: '#64748b', marginTop: 2 },
  section: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  transcriptionText: { fontSize: 15, lineHeight: 22, color: '#334155' },
  durationText: { fontSize: 13, color: '#94a3b8', marginTop: 8 },
  structureBtn: {
    backgroundColor: '#7c3aed',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 16,
  },
  structureBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  structuredSection: { marginBottom: 16 },
  shareBtn: {
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 32,
    borderWidth: 1.5,
    borderColor: '#2563eb',
    backgroundColor: '#eff6ff',
  },
  shareBtnText: { color: '#2563eb', fontSize: 16, fontWeight: '600' },
  errorText: { color: '#dc2626', textAlign: 'center', marginBottom: 16 },
});
