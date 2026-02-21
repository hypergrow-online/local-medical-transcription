import { ScrollView, Text, StyleSheet } from 'react-native';
import { useRef, useEffect } from 'react';

type Props = {
  transcription: string;
  placeholder?: string;
};

export function TranscriptionView({ transcription, placeholder }: Props) {
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [transcription]);

  return (
    <ScrollView ref={scrollRef} style={styles.container}>
      {transcription ? (
        <Text style={styles.text}>{transcription}</Text>
      ) : (
        <Text style={styles.placeholder}>
          {placeholder ?? 'La transcripcion aparecera aqui...'}
        </Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  text: { fontSize: 16, lineHeight: 24, color: '#1e293b' },
  placeholder: {
    color: '#cbd5e1',
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 40,
    fontSize: 15,
  },
});
