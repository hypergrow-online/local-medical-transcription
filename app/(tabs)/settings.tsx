import { View, Text, Pressable, StyleSheet, Alert, TextInput, ScrollView } from 'react-native';
import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { DEFAULT_SYSTEM_PROMPT } from '@/features/llm/prompts';
import { useAppStore } from '@/store/useAppStore';
import {
  downloadWhisperModel,
  deleteWhisperModel,
  isWhisperModelDownloaded,
} from '@/features/whisper/whisperService';
import {
  downloadLlmModel,
  deleteLlmModel,
  isLlmModelDownloaded,
  deleteOldLlmModel,
} from '@/features/llm/modelManager';

function ModelCard({
  title,
  description,
  status,
  progress,
  onDownload,
  onDelete,
}: {
  title: string;
  description: string;
  status: string;
  progress: number;
  onDownload: () => void;
  onDelete: () => void;
}) {
  return (
    <View style={styles.modelCard}>
      <Text style={styles.modelTitle}>{title}</Text>
      <Text style={styles.modelDesc}>{description}</Text>

      {status === 'not_downloaded' && (
        <Pressable style={styles.downloadBtn} onPress={onDownload}>
          <Ionicons name="cloud-download-outline" size={20} color="#fff" />
          <Text style={styles.downloadBtnText}>Descargar</Text>
        </Pressable>
      )}

      {status === 'downloading' && (
        <View style={styles.progressContainer}>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${Math.round(progress * 100)}%` }]} />
          </View>
          <Text style={styles.progressText}>{Math.round(progress * 100)}%</Text>
        </View>
      )}

      {status === 'ready' && (
        <View style={styles.readyRow}>
          <View style={styles.readyBadge}>
            <Ionicons name="checkmark-circle" size={18} color="#16a34a" />
            <Text style={styles.readyText}>Listo</Text>
          </View>
          <Pressable style={styles.deleteBtn} onPress={onDelete}>
            <Ionicons name="trash-outline" size={18} color="#dc2626" />
          </Pressable>
        </View>
      )}

      {status === 'error' && (
        <Pressable style={styles.retryBtn} onPress={onDownload}>
          <Ionicons name="refresh-outline" size={20} color="#fff" />
          <Text style={styles.downloadBtnText}>Reintentar</Text>
        </Pressable>
      )}
    </View>
  );
}

export default function SettingsScreen() {
  const store = useAppStore();
  const [promptText, setPromptText] = useState(store.customSystemPrompt || DEFAULT_SYSTEM_PROMPT);
  const [promptModified, setPromptModified] = useState(false);

  function handleSavePrompt() {
    const trimmed = promptText.trim();
    if (trimmed === DEFAULT_SYSTEM_PROMPT.trim()) {
      store.setCustomSystemPrompt(null);
    } else {
      store.setCustomSystemPrompt(trimmed);
    }
    setPromptModified(false);
    Alert.alert('Guardado', 'El prompt se aplicara en la proxima estructuracion.');
  }

  function handleResetPrompt() {
    setPromptText(DEFAULT_SYSTEM_PROMPT);
    store.setCustomSystemPrompt(null);
    setPromptModified(false);
  }

  useEffect(() => {
    // Eliminar modelo viejo (Llama 1B) si existe
    deleteOldLlmModel().then((deleted) => {
      if (deleted) {
        console.log('[SETTINGS] Modelo Llama 1B antiguo eliminado');
        store.setLlmModelStatus('not_downloaded');
        store.setLlmModelPath(null);
      }
    });

    // Verificar estado de modelos al montar
    isWhisperModelDownloaded().then((exists) => {
      if (exists && store.whisperModelStatus !== 'ready') {
        store.setWhisperModelStatus('ready');
      }
    });
    isLlmModelDownloaded().then((exists) => {
      if (exists && store.llmModelStatus !== 'ready') {
        store.setLlmModelStatus('ready');
      } else if (!exists && store.llmModelStatus === 'ready') {
        // El modelo cambio, forzar re-descarga
        store.setLlmModelStatus('not_downloaded');
        store.setLlmModelPath(null);
      }
    });
  }, []);

  const handleDownloadWhisper = async () => {
    try {
      store.setWhisperModelStatus('downloading');
      store.setWhisperDownloadProgress(0);
      const path = await downloadWhisperModel((progress) => {
        store.setWhisperDownloadProgress(progress);
      });
      store.setWhisperModelPath(path);
      store.setWhisperModelStatus('ready');
    } catch (e: any) {
      store.setWhisperModelStatus('error');
      Alert.alert('Error', `Descarga fallida: ${e.message}`);
    }
  };

  const handleDeleteWhisper = () => {
    Alert.alert(
      'Eliminar modelo Whisper',
      'Esto eliminara el modelo de reconocimiento de voz (~466 MB).',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            await deleteWhisperModel();
            store.setWhisperModelStatus('not_downloaded');
            store.setWhisperModelPath(null);
          },
        },
      ]
    );
  };

  const handleDownloadLlm = async () => {
    try {
      store.setLlmModelStatus('downloading');
      store.setLlmDownloadProgress(0);
      const path = await downloadLlmModel((progress) => {
        store.setLlmDownloadProgress(progress);
      });
      store.setLlmModelPath(path);
      store.setLlmModelStatus('ready');
    } catch (e: any) {
      store.setLlmModelStatus('error');
      Alert.alert('Error', `Descarga fallida: ${e.message}`);
    }
  };

  const handleDeleteLlm = () => {
    Alert.alert(
      'Eliminar modelo LLM',
      'Esto eliminara el modelo de IA (~1.1 GB). Debera descargarlo nuevamente.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            await deleteLlmModel();
            store.setLlmModelStatus('not_downloaded');
            store.setLlmModelPath(null);
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentInner}>
      <Text style={styles.sectionTitle}>Modelos de IA</Text>
      <Text style={styles.sectionDesc}>
        Descargue los modelos necesarios. Solo se requiere internet para la descarga inicial.
      </Text>

      <ModelCard
        title="Whisper Small (Voz a Texto)"
        description="Reconocimiento de voz en espanol. ~466 MB"
        status={store.whisperModelStatus}
        progress={store.whisperDownloadProgress}
        onDownload={handleDownloadWhisper}
        onDelete={handleDeleteWhisper}
      />

      <ModelCard
        title="Qwen 2.5 1.5B (IA Medica)"
        description="Organiza transcripciones en historias medicas. ~1.1 GB"
        status={store.llmModelStatus}
        progress={store.llmDownloadProgress}
        onDownload={handleDownloadLlm}
        onDelete={handleDeleteLlm}
      />

      <View style={styles.infoSection}>
        <Ionicons name="information-circle-outline" size={20} color="#64748b" />
        <Text style={styles.infoText}>
          Los modelos se almacenan localmente. Espacio total requerido: ~1.6 GB
        </Text>
      </View>

      {/* Editor de System Prompt */}
      <Text style={[styles.sectionTitle, { marginTop: 28 }]}>Prompt del Agente (IA)</Text>
      <Text style={styles.sectionDesc}>
        Edite las instrucciones que recibe la IA para estructurar las historias medicas.
      </Text>

      <TextInput
        style={styles.promptInput}
        multiline
        value={promptText}
        onChangeText={(text) => {
          setPromptText(text);
          setPromptModified(true);
        }}
        placeholder="System prompt..."
        placeholderTextColor="#94a3b8"
      />

      <View style={styles.promptButtons}>
        <Pressable
          style={[styles.savePromptBtn, !promptModified && styles.savePromptBtnDisabled]}
          onPress={handleSavePrompt}
          disabled={!promptModified}
        >
          <Ionicons name="save-outline" size={18} color="#fff" />
          <Text style={styles.savePromptBtnText}>Guardar Prompt</Text>
        </Pressable>

        <Pressable style={styles.resetPromptBtn} onPress={handleResetPrompt}>
          <Ionicons name="refresh-outline" size={18} color="#64748b" />
          <Text style={styles.resetPromptBtnText}>Restaurar Original</Text>
        </Pressable>
      </View>

      {store.customSystemPrompt && (
        <View style={styles.customPromptBadge}>
          <Ionicons name="create-outline" size={16} color="#7c3aed" />
          <Text style={styles.customPromptBadgeText}>Usando prompt personalizado</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  contentInner: { padding: 20, paddingBottom: 40 },
  sectionTitle: { fontSize: 22, fontWeight: '600', color: '#1e293b', marginBottom: 4 },
  sectionDesc: { fontSize: 14, color: '#64748b', marginBottom: 20 },
  modelCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  modelTitle: { fontSize: 16, fontWeight: '600', color: '#1e293b' },
  modelDesc: { fontSize: 14, color: '#64748b', marginTop: 4, marginBottom: 12 },
  downloadBtn: {
    backgroundColor: '#2563eb',
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  downloadBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  retryBtn: {
    backgroundColor: '#f59e0b',
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  progressContainer: { alignItems: 'center', gap: 8 },
  progressBarBg: {
    width: '100%',
    height: 8,
    backgroundColor: '#e2e8f0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#2563eb',
    borderRadius: 4,
  },
  progressText: { fontSize: 14, color: '#2563eb', fontWeight: '600' },
  readyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  readyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  readyText: { fontSize: 15, color: '#16a34a', fontWeight: '500' },
  deleteBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#fef2f2',
  },
  infoSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    padding: 12,
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
  },
  infoText: { fontSize: 13, color: '#64748b', flex: 1 },
  promptInput: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    fontSize: 13,
    lineHeight: 20,
    color: '#1e293b',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    minHeight: 220,
    textAlignVertical: 'top',
    fontFamily: 'monospace',
  },
  promptButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  savePromptBtn: {
    flex: 1,
    backgroundColor: '#2563eb',
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  savePromptBtnDisabled: {
    backgroundColor: '#94a3b8',
  },
  savePromptBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  resetPromptBtn: {
    flex: 1,
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  resetPromptBtnText: { color: '#64748b', fontSize: 14 },
  customPromptBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f5f3ff',
    borderRadius: 8,
  },
  customPromptBadgeText: { color: '#7c3aed', fontSize: 13, fontWeight: '500' },
});
