import {
  View,
  Text,
  TextInput,
  Pressable,
  Modal,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';
import { patientService } from '@/db/patients';
import type { Patient } from '@/types';

type Props = {
  onSelect: (patient: Patient) => void;
};

export function PatientSelector({ onSelect }: Props) {
  const db = useSQLiteContext();
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<Patient[]>([]);
  const [showCreate, setShowCreate] = useState(false);

  // Campos nuevo paciente
  const [nombre, setNombre] = useState('');
  const [cedula, setCedula] = useState('');
  const [fechaNac, setFechaNac] = useState('');
  const [sexo, setSexo] = useState<'M' | 'F'>('M');

  async function handleSearch(text: string) {
    setSearch(text);
    if (text.length >= 2) {
      const found = await patientService.search(db, text);
      setResults(found);
    } else {
      setResults([]);
    }
  }

  function openCreateModal() {
    setNombre('');
    setCedula('');
    setFechaNac('');
    setSexo('M');
    setShowCreate(true);
  }

  async function handleCreate() {
    if (!nombre.trim() || !cedula.trim() || !fechaNac.trim()) {
      Alert.alert('Campos requeridos', 'Nombre, cedula y fecha de nacimiento son obligatorios.');
      return;
    }

    try {
      const id = await patientService.create(db, {
        nombre: nombre.trim(),
        cedula: cedula.trim(),
        fecha_nacimiento: fechaNac.trim(),
        sexo,
      });
      const patient = await patientService.getById(db, id);
      if (patient) {
        setShowCreate(false);
        onSelect(patient);
      }
    } catch (e: any) {
      if (e.message?.includes('UNIQUE')) {
        Alert.alert('Error', 'Ya existe un paciente con esa cedula.');
      } else {
        Alert.alert('Error', `No se pudo crear el paciente: ${e.message}`);
      }
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Seleccionar Paciente</Text>
        <Pressable style={styles.addBtn} onPress={openCreateModal}>
          <Ionicons name="add" size={24} color="#fff" />
        </Pressable>
      </View>

      <TextInput
        style={styles.input}
        placeholder="Buscar por nombre o cedula..."
        placeholderTextColor="#94a3b8"
        value={search}
        onChangeText={handleSearch}
        autoFocus
      />

      <View style={styles.list}>
        {results.length > 0
          ? results.map((item) => (
              <Pressable key={item.id} style={styles.resultCard} onPress={() => onSelect(item)}>
                <Ionicons name="person-outline" size={20} color="#2563eb" />
                <View style={styles.resultInfo}>
                  <Text style={styles.resultName}>{item.nombre}</Text>
                  <Text style={styles.resultCedula}>CI: {item.cedula}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
              </Pressable>
            ))
          : search.length >= 2 && (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No se encontraron pacientes</Text>
                <Pressable style={styles.emptyCreateBtn} onPress={openCreateModal}>
                  <Ionicons name="person-add-outline" size={18} color="#2563eb" />
                  <Text style={styles.emptyCreateText}>Crear nuevo paciente</Text>
                </Pressable>
              </View>
            )}
      </View>

      {/* Modal de creacion */}
      <Modal
        visible={showCreate}
        animationType="slide"
        transparent
        onRequestClose={() => setShowCreate(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setShowCreate(false)} />

          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />

            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Nuevo Paciente</Text>
              <Pressable onPress={() => setShowCreate(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </Pressable>
            </View>

            <ScrollView style={styles.modalForm} keyboardShouldPersistTaps="handled">
              <TextInput
                style={styles.input}
                placeholder="Nombre completo"
                placeholderTextColor="#94a3b8"
                value={nombre}
                onChangeText={setNombre}
                autoCapitalize="words"
                autoFocus
              />
              <TextInput
                style={styles.input}
                placeholder="Cedula (ej: V-12345678)"
                placeholderTextColor="#94a3b8"
                value={cedula}
                onChangeText={setCedula}
              />
              <TextInput
                style={styles.input}
                placeholder="Fecha de nacimiento (YYYY-MM-DD)"
                placeholderTextColor="#94a3b8"
                value={fechaNac}
                onChangeText={setFechaNac}
                keyboardType="numbers-and-punctuation"
              />

              <View style={styles.sexoRow}>
                <Pressable
                  style={[styles.sexoBtn, sexo === 'M' && styles.sexoBtnActive]}
                  onPress={() => setSexo('M')}
                >
                  <Text style={[styles.sexoBtnText, sexo === 'M' && styles.sexoBtnTextActive]}>
                    Masculino
                  </Text>
                </Pressable>
                <Pressable
                  style={[styles.sexoBtn, sexo === 'F' && styles.sexoBtnActive]}
                  onPress={() => setSexo('F')}
                >
                  <Text style={[styles.sexoBtnText, sexo === 'F' && styles.sexoBtnTextActive]}>
                    Femenino
                  </Text>
                </Pressable>
              </View>

              <Pressable style={styles.createBtn} onPress={handleCreate}>
                <Ionicons name="checkmark-circle-outline" size={20} color="#fff" />
                <Text style={styles.createBtnText}>Crear Paciente</Text>
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  title: { fontSize: 20, fontWeight: '600', color: '#1e293b' },
  addBtn: {
    backgroundColor: '#2563eb',
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 12,
    color: '#1e293b',
  },
  list: { flex: 1 },
  resultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 10,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 10,
  },
  resultInfo: { flex: 1 },
  resultName: { fontSize: 15, fontWeight: '500', color: '#1e293b' },
  resultCedula: { fontSize: 13, color: '#64748b' },
  emptyContainer: { alignItems: 'center', marginTop: 24, gap: 16 },
  emptyText: { textAlign: 'center', color: '#94a3b8', fontSize: 15 },
  emptyCreateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#eff6ff',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  emptyCreateText: { color: '#2563eb', fontSize: 15, fontWeight: '500' },
  // Modal
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalContent: {
    backgroundColor: '#f8fafc',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 40,
    maxHeight: '85%',
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#cbd5e1',
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  modalTitle: { fontSize: 20, fontWeight: '600', color: '#1e293b' },
  modalForm: { paddingHorizontal: 20 },
  sexoRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  sexoBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  sexoBtnActive: { borderColor: '#2563eb', backgroundColor: '#eff6ff' },
  sexoBtnText: { fontSize: 15, color: '#64748b' },
  sexoBtnTextActive: { color: '#2563eb', fontWeight: '600' },
  createBtn: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 12,
  },
  createBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
