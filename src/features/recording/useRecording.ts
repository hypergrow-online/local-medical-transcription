import { useState, useRef, useCallback, useEffect } from 'react';
import { Alert } from 'react-native';
import { Audio } from 'expo-av';

// Este hook ahora solo maneja permisos y timer.
// La grabacion real la hace whisper.rn con transcribeRealtime().
export function useRecording() {
  const [hasPermission, setHasPermission] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    Audio.requestPermissionsAsync().then(({ status }) => {
      console.log('[RECORDING] Permiso microfono:', status);
      setHasPermission(status === 'granted');
    });
  }, []);

  const startTimer = useCallback(() => {
    console.log('[RECORDING] Timer iniciado');
    setIsRecording(true);
    setDuration(0);

    timerRef.current = setInterval(() => {
      setDuration((prev) => prev + 1);
    }, 1000);
  }, []);

  const stopTimer = useCallback(() => {
    console.log('[RECORDING] Timer detenido, duracion:', duration);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsRecording(false);
  }, [duration]);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (hasPermission) return true;

    const { status } = await Audio.requestPermissionsAsync();
    const granted = status === 'granted';
    setHasPermission(granted);

    if (!granted) {
      Alert.alert(
        'Permiso requerido',
        'Se necesita acceso al microfono para grabar notas de voz.'
      );
    }

    return granted;
  }, [hasPermission]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return {
    hasPermission,
    isRecording,
    duration,
    startTimer,
    stopTimer,
    requestPermission,
  };
}
