import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MEDICAL_SECTIONS } from '@/constants/medicalSections';
import type { MedicalRecord } from '@/types';

type Props = {
  record: MedicalRecord;
  streamingText?: string;
  isProcessing?: boolean;
};

export function MedicalRecordView({ record, streamingText, isProcessing }: Props) {
  if (isProcessing && streamingText) {
    return (
      <View style={styles.streamingContainer}>
        <Text style={styles.streamingLabel}>Procesando con IA...</Text>
        <Text style={styles.streamingText}>{streamingText}</Text>
      </View>
    );
  }

  const hasSections = MEDICAL_SECTIONS.some((s) => record[s.key]);

  return (
    <ScrollView style={styles.container}>
      {!hasSections && (
        <Text style={styles.noData}>
          No se ha procesado con IA aun. Presione "Estructurar con IA" para organizar la transcripcion.
        </Text>
      )}
      {MEDICAL_SECTIONS.map((section) => {
        const value = record[section.key];
        if (!value) return null;
        return (
          <View key={section.key} style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name={section.icon as any} size={20} color="#2563eb" />
              <Text style={styles.sectionTitle}>{section.label}</Text>
            </View>
            <Text style={styles.sectionContent}>{value}</Text>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  section: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
    color: '#1e293b',
  },
  sectionContent: {
    fontSize: 15,
    lineHeight: 22,
    color: '#334155',
  },
  noData: {
    textAlign: 'center',
    color: '#94a3b8',
    fontSize: 15,
    marginTop: 40,
    paddingHorizontal: 20,
  },
  streamingContainer: {
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    padding: 16,
    margin: 4,
  },
  streamingLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563eb',
    marginBottom: 8,
  },
  streamingText: {
    fontSize: 14,
    lineHeight: 20,
    color: '#1e293b',
  },
});
