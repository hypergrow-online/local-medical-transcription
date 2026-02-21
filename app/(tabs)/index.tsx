import { View, Text, Pressable, FlatList, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { recordService } from '@/db/records';
import type { MedicalRecordWithPatient } from '@/types';

export default function HomeScreen() {
  const db = useSQLiteContext();
  const [recentRecords, setRecentRecords] = useState<MedicalRecordWithPatient[]>([]);

  useFocusEffect(
    useCallback(() => {
      recordService.getRecent(db, 5).then(setRecentRecords);
    }, [db])
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Historia Medica</Text>
      <Text style={styles.subtitle}>Transcripcion medica por voz con IA</Text>

      <Pressable
        style={styles.recordButton}
        onPress={() => router.push('/new-recording')}
      >
        <Ionicons name="mic" size={32} color="#fff" />
        <Text style={styles.recordButtonText}>Nueva Grabacion</Text>
      </Pressable>

      <Text style={styles.sectionTitle}>Recientes</Text>
      <FlatList
        data={recentRecords}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <Pressable
            style={styles.recordCard}
            onPress={() => router.push(`/record/${item.id}`)}
          >
            <View style={styles.cardHeader}>
              <Ionicons name="person-outline" size={18} color="#2563eb" />
              <Text style={styles.cardTitle}>{item.patient_nombre}</Text>
            </View>
            <Text style={styles.cardDate}>{item.created_at}</Text>
            {item.diagnostico && (
              <Text style={styles.cardDiag} numberOfLines={1}>
                Dx: {item.diagnostico}
              </Text>
            )}
            <View style={styles.cardBadge}>
              <Text
                style={[
                  styles.badgeText,
                  item.llm_procesado ? styles.badgeReady : styles.badgePending,
                ]}
              >
                {item.llm_procesado ? 'Estructurado' : 'Sin procesar'}
              </Text>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="document-text-outline" size={48} color="#cbd5e1" />
            <Text style={styles.emptyText}>No hay historias recientes</Text>
            <Text style={styles.emptySubtext}>
              Presione "Nueva Grabacion" para comenzar
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f8fafc' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#1e293b' },
  subtitle: { fontSize: 15, color: '#64748b', marginBottom: 24 },
  recordButton: {
    backgroundColor: '#2563eb',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 32,
    elevation: 4,
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  recordButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 12,
    color: '#1e293b',
  },
  recordCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardTitle: { fontSize: 16, fontWeight: '500', color: '#1e293b' },
  cardDate: { fontSize: 13, color: '#64748b', marginTop: 4 },
  cardDiag: { fontSize: 14, color: '#334155', marginTop: 4 },
  cardBadge: { marginTop: 8 },
  badgeText: {
    fontSize: 12,
    fontWeight: '500',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: 'hidden',
  },
  badgeReady: { backgroundColor: '#dcfce7', color: '#166534' },
  badgePending: { backgroundColor: '#fef3c7', color: '#92400e' },
  emptyContainer: { alignItems: 'center', marginTop: 40 },
  emptyText: { textAlign: 'center', color: '#94a3b8', marginTop: 12, fontSize: 16 },
  emptySubtext: { textAlign: 'center', color: '#cbd5e1', marginTop: 4, fontSize: 14 },
});
