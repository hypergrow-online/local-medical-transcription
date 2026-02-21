import { View, Text, Pressable, StyleSheet, Alert } from 'react-native';
import { useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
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

  useEffect(() => {
    // Verificar estado de modelos al montar
    isWhisperModelDownloaded().then((exists) => {
      if (exists && store.whisperModelStatus !== 'ready') {
        store.setWhisperModelStatus('ready');
      }
    });
    isLlmModelDownloaded().then((exists) => {
      if (exists && store.llmModelStatus !== 'ready') {
        store.setLlmModelStatus('ready');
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
      'Esto eliminara el modelo de IA (~800 MB). Debera descargarlo nuevamente.',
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
    <View style={styles.container}>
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
        title="Llama 3.2 1B (IA Medica)"
        description="Organiza transcripciones en historias medicas. ~800 MB"
        status={store.llmModelStatus}
        progress={store.llmDownloadProgress}
        onDownload={handleDownloadLlm}
        onDelete={handleDeleteLlm}
      />

      <View style={styles.infoSection}>
        <Ionicons name="information-circle-outline" size={20} color="#64748b" />
        <Text style={styles.infoText}>
          Los modelos se almacenan localmente. Espacio total requerido: ~1.3 GB
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f8fafc' },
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
});
