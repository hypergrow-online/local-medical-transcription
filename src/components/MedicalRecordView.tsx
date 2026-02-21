import { View, Text, StyleSheet } from 'react-native';

type Props = {
  text: string | null;
  streamingText?: string;
  isProcessing?: boolean;
};

export function MedicalRecordView({ text, streamingText, isProcessing }: Props) {
  if (isProcessing) {
    return (
      <View style={styles.container}>
        <Text style={styles.processingLabel}>Procesando con IA...</Text>
        <Text style={styles.content}>{streamingText || 'Iniciando...'}</Text>
      </View>
    );
  }

  if (!text) {
    return (
      <View style={styles.container}>
        <Text style={styles.noData}>
          No se ha procesado con IA aun. Presione "Estructurar con IA" para redactar la historia clinica.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.content}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  content: {
    fontSize: 15,
    lineHeight: 24,
    color: '#1e293b',
  },
  processingLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563eb',
    marginBottom: 8,
  },
  noData: {
    textAlign: 'center',
    color: '#94a3b8',
    fontSize: 15,
    paddingVertical: 20,
  },
});
