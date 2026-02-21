import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';

type Props = {
  isRecording: boolean;
  duration: number;
  liveText?: string;
  onStart: () => void;
  onStop: () => void;
  disabled?: boolean;
};

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function PulsingDot() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setVisible((v) => !v);
    }, 600);
    return () => clearInterval(interval);
  }, []);

  return (
    <View style={[styles.pulsingDot, { opacity: visible ? 1 : 0.3 }]} />
  );
}

export function RecordingControls({ isRecording, duration, liveText, onStart, onStop, disabled }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.duration}>{formatDuration(duration)}</Text>

      {isRecording && (
        <View style={styles.recordingIndicator}>
          <PulsingDot />
          <Text style={styles.recordingLabel}>Grabando y transcribiendo...</Text>
        </View>
      )}

      <Pressable
        style={[
          styles.button,
          isRecording && styles.buttonRecording,
          disabled && styles.buttonDisabled,
        ]}
        onPress={isRecording ? onStop : onStart}
        disabled={disabled}
      >
        <Ionicons
          name={isRecording ? 'stop' : 'mic'}
          size={40}
          color="#fff"
        />
      </Pressable>
      <Text style={styles.hint}>
        {disabled
          ? 'Cargando modelo...'
          : isRecording
            ? 'Toque para detener'
            : 'Toque para grabar'}
      </Text>

      {isRecording && liveText ? (
        <View style={styles.liveTextBox}>
          <Text style={styles.liveTextLabel}>Transcripcion en vivo:</Text>
          <Text style={styles.liveText}>{liveText}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', paddingVertical: 24 },
  duration: {
    fontSize: 48,
    fontWeight: '300',
    color: '#1e293b',
    marginBottom: 16,
    fontVariant: ['tabular-nums'],
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 20,
  },
  pulsingDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#dc2626',
  },
  recordingLabel: {
    fontSize: 14,
    color: '#dc2626',
    fontWeight: '500',
  },
  button: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  buttonRecording: { backgroundColor: '#dc2626' },
  buttonDisabled: { backgroundColor: '#94a3b8' },
  hint: { marginTop: 12, fontSize: 14, color: '#64748b' },
  liveTextBox: {
    marginTop: 20,
    backgroundColor: '#f0fdf4',
    borderRadius: 12,
    padding: 16,
    width: '100%',
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  liveTextLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#16a34a',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  liveText: {
    fontSize: 15,
    lineHeight: 22,
    color: '#1e293b',
  },
});
