import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Alert,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Share,
} from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';
import { useRecording } from '@/features/recording/useRecording';
import { useWhisper } from '@/features/whisper/useWhisper';
import { useLlamaContext } from '@/features/llm/LlamaProvider';
import { useStructureTranscription } from '@/features/llm/useLlama';
import { recordService } from '@/db/records';
import { RecordingControls } from '@/components/RecordingControls';
import { MedicalRecordView } from '@/components/MedicalRecordView';
import { PatientSelector } from '@/components/PatientSelector';
import type { Patient } from '@/types';

type Step = 'patient' | 'recording' | 'review' | 'structuring' | 'result';

export default function NewRecordingScreen() {
  const db = useSQLiteContext();
  const recording = useRecording();
  const whisper = useWhisper();
  const llama = useLlamaContext();
  const structurer = useStructureTranscription();

  const [step, setStep] = useState<Step>('patient');
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [editableTranscription, setEditableTranscription] = useState('');

  // Paso 1: Seleccionar paciente
  function handleSelectPatient(patient: Patient) {
    console.log('[FLOW] Paciente seleccionado:', patient.nombre);
    setSelectedPatient(patient);
    setStep('recording');
    // Cargar whisper en background
    if (!whisper.isReady) {
      whisper.loadModel();
    }
  }

  // Paso 2: Iniciar grabacion con whisper.rn (graba audio PCM nativo)
  async function handleStartRecording() {
    console.log('[FLOW] handleStartRecording');

    const hasPermission = await recording.requestPermission();
    if (!hasPermission) return;

    if (!whisper.isReady) {
      console.log('[FLOW] Whisper no listo, esperando...');
      Alert.alert('Espere', 'El modelo de voz aun se esta cargando.');
      return;
    }

    // Iniciar timer + grabacion de audio via whisper.rn
    recording.startTimer();
    await whisper.startRecording();
    console.log('[FLOW] Grabacion iniciada');
  }

  // Detener grabacion y transcribir el audio WAV capturado
  async function handleStopRecording() {
    console.log('[FLOW] handleStopRecording');
    recording.stopTimer();

    // Detener grabacion y transcribir archivo WAV (modo batch)
    const text = await whisper.stopAndTranscribe();
    console.log('[FLOW] Transcripcion completada, length:', text?.length, 'texto:', text?.substring(0, 200));

    if (!text || text.trim().length === 0) {
      console.warn('[FLOW] Transcripcion vacia!');
      Alert.alert('Aviso', 'No se detecto voz. Intente grabar de nuevo hablando mas fuerte y claro.');
      return;
    }

    setEditableTranscription(text);
    setStep('review');
  }

  // Paso 3: Estructurar con LLM
  async function handleStructure() {
    setStep('structuring');

    // Liberar whisper para dejar memoria al LLM
    await whisper.releaseModel();
    console.log('[FLOW] Whisper liberado, cargando LLM...');

    // Cargar LLM si no esta listo
    const modelLoaded = llama.isReady || await llama.loadModel();

    if (!modelLoaded) {
      Alert.alert('Modelo no disponible', 'Descargue el modelo LLM en Ajustes primero.');
      setStep('review');
      return;
    }

    const result = await structurer.structureTranscription(editableTranscription);
    if (result) {
      setStep('result');
    } else {
      Alert.alert('Error', structurer.error || 'No se pudo estructurar la transcripcion.');
      setStep('review');
    }
  }

  // Formatear historia medica como texto para compartir por WhatsApp
  // Convierte subtitulos como "Motivo de consulta:" a negritas de WhatsApp "*Motivo de consulta:*"
  // Convierte titulos de seccion a negritas WhatsApp
  // Detecta lineas como "Enfermedad actual:", "Diagnostico presuntivo:", "Torax:", "PA:" etc.
  function formatForWhatsApp(text: string): string {
    return text.replace(/^([A-ZÁÉÍÓÚa-záéíóú][A-ZÁÉÍÓÚa-záéíóúñÑ /]+:)\s*$/gm, '*$1*');
  }

  function formatMedicalRecordText(): string {
    const lines: string[] = [];
    lines.push('*HISTORIA MEDICA*');
    if (selectedPatient) {
      lines.push(`*Paciente:* ${selectedPatient.nombre}`);
      if (selectedPatient.cedula) lines.push(`*Cedula:* ${selectedPatient.cedula}`);
    }
    lines.push(`*Fecha:* ${new Date().toLocaleDateString('es-VE', { day: '2-digit', month: '2-digit', year: 'numeric' })}`);
    lines.push('');
    if (structurer.result) {
      lines.push(formatForWhatsApp(structurer.result));
    }
    return lines.join('\n').trim();
  }

  async function handleShare() {
    const text = formatMedicalRecordText();
    try {
      await Share.share({ message: text });
    } catch (e: any) {
      Alert.alert('Error', 'No se pudo compartir el texto.');
    }
  }

  // Paso 4: Guardar
  async function handleSave() {
    if (!selectedPatient || !structurer.result) return;

    try {
      const recordId = await recordService.create(db, {
        patient_id: selectedPatient.id,
        transcripcion_cruda: editableTranscription,
        duracion_audio: recording.duration,
      });
      await recordService.updateStructuredText(db, recordId, structurer.result);

      Alert.alert('Guardado', 'La historia medica se guardo exitosamente.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (e: any) {
      Alert.alert('Error', `No se pudo guardar: ${e.message}`);
    }
  }

  // Guardar solo transcripcion (sin LLM)
  async function handleSaveRaw() {
    if (!selectedPatient) return;

    try {
      await recordService.create(db, {
        patient_id: selectedPatient.id,
        transcripcion_cruda: editableTranscription,
        duracion_audio: recording.duration,
      });

      Alert.alert('Guardado', 'La transcripcion se guardo. Puede estructurarla con IA despues.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (e: any) {
      Alert.alert('Error', `No se pudo guardar: ${e.message}`);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Indicador de pasos */}
      <View style={styles.stepsBar}>
        {['Paciente', 'Grabar', 'Revisar', 'IA', 'Guardar'].map((label, i) => {
          const stepIndex = { patient: 0, recording: 1, review: 2, structuring: 3, result: 4 }[step];
          const isActive = i <= stepIndex;
          return (
            <View key={label} style={styles.stepItem}>
              <View style={[styles.stepDot, isActive && styles.stepDotActive]} />
              <Text style={[styles.stepLabel, isActive && styles.stepLabelActive]}>{label}</Text>
            </View>
          );
        })}
      </View>

      {/* Contenido segun paso */}
      <ScrollView style={styles.content} contentContainerStyle={styles.contentInner}>
        {step === 'patient' && (
          <PatientSelector onSelect={handleSelectPatient} />
        )}

        {step === 'recording' && (
          <View>
            <View style={styles.patientBanner}>
              <Ionicons name="person-outline" size={18} color="#2563eb" />
              <Text style={styles.patientBannerText}>{selectedPatient?.nombre}</Text>
            </View>

            <RecordingControls
              isRecording={whisper.isRecording || whisper.isTranscribing}
              duration={recording.duration}
              liveText={whisper.isTranscribing ? 'Transcribiendo audio...' : undefined}
              onStart={handleStartRecording}
              onStop={handleStopRecording}
              disabled={whisper.state === 'loading' || whisper.isTranscribing}
            />

            {whisper.state === 'loading' && (
              <Text style={styles.loadingText}>Cargando modelo de voz...</Text>
            )}
            {whisper.isTranscribing && (
              <Text style={styles.loadingText}>Procesando audio, esto puede tomar un momento...</Text>
            )}
            {whisper.error && (
              <Text style={styles.errorText}>{whisper.error}</Text>
            )}
          </View>
        )}

        {step === 'review' && (
          <View style={{ flex: 1 }}>
            <Text style={styles.stepTitle}>Revise la transcripcion</Text>
            <Text style={styles.stepDesc}>
              Puede editar el texto antes de procesarlo con IA.
            </Text>

            <TextInput
              style={styles.editableTranscription}
              multiline
              value={editableTranscription}
              onChangeText={setEditableTranscription}
              placeholder="Transcripcion..."
              placeholderTextColor="#94a3b8"
            />

            <View style={styles.reviewButtons}>
              <Pressable style={styles.primaryBtn} onPress={handleStructure}>
                <Ionicons name="sparkles-outline" size={20} color="#fff" />
                <Text style={styles.primaryBtnText}>Estructurar con IA</Text>
              </Pressable>

              <Pressable style={styles.secondaryBtn} onPress={handleSaveRaw}>
                <Text style={styles.secondaryBtnText}>Guardar sin IA</Text>
              </Pressable>
            </View>
          </View>
        )}

        {step === 'structuring' && (
          <View>
            <Text style={styles.stepTitle}>Procesando con IA...</Text>
            <View style={styles.streamingBox}>
              <Text style={styles.streamingText}>
                {structurer.streamingText || 'Iniciando...'}
              </Text>
            </View>
          </View>
        )}

        {step === 'result' && structurer.result && (
          <View>
            <Text style={styles.stepTitle}>Historia Clinica</Text>

            <MedicalRecordView text={structurer.result} />

            <Pressable style={styles.saveBtn} onPress={handleSave}>
              <Ionicons name="checkmark-circle-outline" size={22} color="#fff" />
              <Text style={styles.saveBtnText}>Guardar Historia Medica</Text>
            </Pressable>

            <Pressable style={styles.shareBtn} onPress={handleShare}>
              <Ionicons name="share-social-outline" size={22} color="#2563eb" />
              <Text style={styles.shareBtnText}>Compartir / Copiar</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  stepsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  stepItem: { alignItems: 'center', gap: 4 },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#e2e8f0',
  },
  stepDotActive: { backgroundColor: '#2563eb' },
  stepLabel: { fontSize: 11, color: '#94a3b8' },
  stepLabelActive: { color: '#2563eb', fontWeight: '500' },
  content: { flex: 1 },
  contentInner: { padding: 20, flexGrow: 1 },
  patientBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#eff6ff',
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  patientBannerText: { fontSize: 15, fontWeight: '500', color: '#1e40af' },
  loadingText: { textAlign: 'center', color: '#64748b', marginTop: 12 },
  errorText: { textAlign: 'center', color: '#dc2626', marginTop: 8 },
  stepTitle: { fontSize: 20, fontWeight: '600', color: '#1e293b', marginBottom: 4 },
  stepDesc: { fontSize: 14, color: '#64748b', marginBottom: 16 },
  editableTranscription: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    fontSize: 15,
    lineHeight: 22,
    color: '#1e293b',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    minHeight: 200,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  reviewButtons: { gap: 12 },
  primaryBtn: {
    backgroundColor: '#7c3aed',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  secondaryBtn: {
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  secondaryBtnText: { color: '#64748b', fontSize: 15 },
  streamingBox: {
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    minHeight: 200,
  },
  streamingText: { fontSize: 14, lineHeight: 20, color: '#1e293b' },
  saveBtn: {
    backgroundColor: '#16a34a',
    borderRadius: 12,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 20,
  },
  saveBtnText: { color: '#fff', fontSize: 17, fontWeight: '600' },
  shareBtn: {
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
    marginBottom: 40,
    borderWidth: 1.5,
    borderColor: '#2563eb',
    backgroundColor: '#eff6ff',
  },
  shareBtnText: { color: '#2563eb', fontSize: 16, fontWeight: '600' },
});
