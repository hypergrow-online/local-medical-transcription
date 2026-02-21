import { View, Text, TextInput, FlatList, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { recordService } from '@/db/records';
import type { MedicalRecordWithPatient } from '@/types';

export default function RecordsScreen() {
  const db = useSQLiteContext();
  const [records, setRecords] = useState<MedicalRecordWithPatient[]>([]);
  const [search, setSearch] = useState('');

  const loadRecords = useCallback(async () => {
    const all = await recordService.getRecent(db, 100);
    setRecords(all);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      loadRecords();
    }, [loadRecords])
  );

  const filtered = search
    ? records.filter(
        (r) =>
          r.patient_nombre.toLowerCase().includes(search.toLowerCase()) ||
          r.diagnostico?.toLowerCase().includes(search.toLowerCase())
      )
    : records;

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.searchInput}
        placeholder="Buscar por paciente o diagnostico..."
        placeholderTextColor="#94a3b8"
        value={search}
        onChangeText={setSearch}
      />

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() => router.push(`/record/${item.id}`)}
          >
            <View style={styles.cardRow}>
              <Ionicons name="person-outline" size={18} color="#2563eb" />
              <Text style={styles.cardName}>{item.patient_nombre}</Text>
              <Text style={styles.cardDate}>{item.created_at.split('T')[0]}</Text>
            </View>
            {item.motivo_consulta && (
              <Text style={styles.cardMotivo} numberOfLines={2}>
                {item.motivo_consulta}
              </Text>
            )}
            {item.diagnostico && (
              <Text style={styles.cardDiag} numberOfLines={1}>
                Dx: {item.diagnostico}
              </Text>
            )}
          </Pressable>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="search-outline" size={48} color="#cbd5e1" />
            <Text style={styles.emptyText}>
              {search ? 'Sin resultados' : 'No hay historias medicas'}
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#f8fafc' },
  searchInput: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 12,
    color: '#1e293b',
  },
  card: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardName: { fontSize: 16, fontWeight: '500', color: '#1e293b', flex: 1 },
  cardDate: { fontSize: 13, color: '#64748b' },
  cardMotivo: { fontSize: 14, color: '#475569', marginTop: 6 },
  cardDiag: { fontSize: 14, color: '#334155', marginTop: 4, fontWeight: '500' },
  empty: { alignItems: 'center', marginTop: 60 },
  emptyText: { color: '#94a3b8', fontSize: 16, marginTop: 12 },
});
