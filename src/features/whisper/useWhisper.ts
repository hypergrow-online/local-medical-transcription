import { useState, useRef, useCallback } from 'react';
import {
  initWhisper,
  WhisperContext,
  TranscribeRealtimeHandle,
} from 'whisper.rn';
import * as FileSystem from 'expo-file-system/legacy';
import { getWhisperModelPath, isWhisperModelDownloaded } from './whisperService';

type WhisperState = 'unloaded' | 'loading' | 'ready' | 'recording' | 'transcribing' | 'error';

// Convierte URI file:// a ruta nativa del filesystem
// FileSystem.documentDirectory devuelve "file:///data/user/0/.../files/"
// Pero Java FileOutputStream/FileInputStream necesitan "/data/user/0/.../files/"
function toNativePath(uri: string): string {
  return uri.replace(/^file:\/\//, '');
}

// URI para expo-file-system (con file://)
function getRecordingOutputUri(): string {
  return `${FileSystem.documentDirectory}whisper_recording.wav`;
}

// Ruta nativa para whisper.rn (sin file://)
function getRecordingOutputNativePath(): string {
  return toNativePath(getRecordingOutputUri());
}

export function useWhisper() {
  const contextRef = useRef<WhisperContext | null>(null);
  const realtimeRef = useRef<TranscribeRealtimeHandle | null>(null);
  const [state, setState] = useState<WhisperState>('unloaded');
  const [error, setError] = useState<string | null>(null);
  const [liveText, setLiveText] = useState('');

  const loadModel = useCallback(async () => {
    console.log('[WHISPER] loadModel llamado, state actual:', state);
    if (contextRef.current || state === 'loading') {
      console.log('[WHISPER] Ya cargado o cargando, ignorando');
      return;
    }

    const downloaded = await isWhisperModelDownloaded();
    console.log('[WHISPER] Modelo descargado:', downloaded);
    if (!downloaded) {
      setError('Modelo Whisper no descargado. Vaya a Ajustes.');
      setState('error');
      return;
    }

    setState('loading');
    setError(null);

    try {
      const modelPath = getWhisperModelPath();
      console.log('[WHISPER] Cargando modelo desde:', modelPath);
      const ctx = await initWhisper({
        filePath: modelPath,
        language: 'es',
      });
      console.log('[WHISPER] Modelo cargado exitosamente');
      contextRef.current = ctx;
      setState('ready');
    } catch (e: any) {
      console.error('[WHISPER] Error cargando modelo:', e);
      setError(`Error cargando Whisper: ${e.message}`);
      setState('error');
    }
  }, [state]);

  // Iniciar grabacion usando whisper.rn como grabador de audio PCM nativo.
  // Se usa transcribeRealtime() con audioOutputPath para guardar el WAV.
  // La transcripcion realtime se ignora (modelo demasiado lento para tiempo real).
  // Despues de detener se transcribe el archivo WAV en modo batch.
  const startRecording = useCallback(async () => {
    const ctx = contextRef.current;
    if (!ctx) {
      console.error('[WHISPER] Contexto es null');
      setError('Whisper no esta cargado');
      return;
    }

    const nativePath = getRecordingOutputNativePath();
    console.log('[WHISPER] Iniciando grabacion con audioOutputPath (nativo):', nativePath);
    setState('recording');
    setError(null);
    setLiveText('');

    try {
      // Usar realtimeAudioMinSec muy alto para que NO intente transcribir durante la grabacion.
      // Solo queremos que grabe audio PCM y lo guarde en el archivo.
      const options = {
        language: 'es',
        maxLen: 0,
        translate: false,
        realtimeAudioSec: 300, // maximo 5 minutos
        realtimeAudioSliceSec: 300, // un solo slice gigante
        realtimeAudioMinSec: 300, // no transcribir hasta tener 300s (nunca durante grabacion)
        audioOutputPath: nativePath, // ruta NATIVA sin file:// para Java FileOutputStream
      };
      console.log('[WHISPER] Opciones:', JSON.stringify(options));

      const handle = await ctx.transcribeRealtime(options);
      console.log('[WHISPER] Grabacion iniciada (audio se guarda en:', nativePath, ')');

      // Subscribir para detectar errores, pero ignorar resultados de transcripcion
      handle.subscribe((event: any) => {
        console.log('[WHISPER-RT] Evento:', JSON.stringify({
          isCapturing: event.isCapturing,
          recordingTime: event.recordingTime,
          code: event.code,
          error: event.error,
        }));

        if (event.error) {
          console.error('[WHISPER-RT] Error:', event.error);
          setError(event.error);
        }
      });

      realtimeRef.current = handle;
    } catch (e: any) {
      console.error('[WHISPER] Error iniciando grabacion:', e);
      setError(`Error grabando: ${e.message}`);
      setState('ready');
    }
  }, []);

  // Detener grabacion y transcribir el archivo WAV guardado en modo batch
  const stopAndTranscribe = useCallback(async (): Promise<string> => {
    console.log('[WHISPER] Deteniendo grabacion...');

    // 1. Detener la grabacion realtime
    if (realtimeRef.current) {
      await realtimeRef.current.stop();
      realtimeRef.current = null;
      console.log('[WHISPER] Grabacion detenida');
    }

    // Esperar un momento para que el archivo se cierre completamente
    await new Promise(resolve => setTimeout(resolve, 500));

    // 2. Verificar que el archivo de audio existe (usar URI para expo-file-system)
    const outputUri = getRecordingOutputUri();
    const nativePath = getRecordingOutputNativePath();
    const fileInfo = await FileSystem.getInfoAsync(outputUri);
    console.log('[WHISPER] Archivo de audio (URI):', outputUri);
    console.log('[WHISPER] Archivo de audio (nativo):', nativePath);
    console.log('[WHISPER] Archivo info:', JSON.stringify(fileInfo));

    if (!fileInfo.exists || (fileInfo as any).size < 1000) {
      console.error('[WHISPER] Archivo de audio no existe o muy pequeno');
      setState('ready');
      return '';
    }

    console.log('[WHISPER] Archivo WAV encontrado, tamano:', (fileInfo as any).size, 'bytes');

    // 3. Transcribir el archivo WAV en modo batch (usar ruta nativa para whisper.rn)
    console.log('[WHISPER] Iniciando transcripcion batch del archivo WAV...');
    setState('transcribing');
    setLiveText('Transcribiendo audio...');

    const ctx = contextRef.current;
    if (!ctx) {
      console.error('[WHISPER] Contexto liberado durante grabacion');
      setState('ready');
      return '';
    }

    try {
      const { promise } = ctx.transcribe(nativePath, {
        language: 'es',
        maxLen: 0,
        translate: false,
      });

      const result = await promise;
      console.log('[WHISPER] Transcripcion batch completada:', JSON.stringify(result).substring(0, 300));

      setState('ready');

      // Extraer texto
      let text = '';
      if (typeof result.result === 'string' && result.result.trim()) {
        text = result.result.trim();
      } else if (Array.isArray(result.segments)) {
        text = result.segments
          .map((s: any) => s.text?.trim())
          .filter(Boolean)
          .join(' ')
          .trim();
      }

      console.log('[WHISPER] Texto final:', text.length, text.substring(0, 200));
      setLiveText(text);

      // Limpiar archivo temporal (usar URI para expo-file-system)
      try {
        await FileSystem.deleteAsync(outputUri, { idempotent: true });
      } catch {
        // Ignorar error al limpiar
      }

      return text;
    } catch (e: any) {
      console.error('[WHISPER] Error en transcripcion batch:', e);
      setError(`Error transcribiendo: ${e.message}`);
      setState('ready');
      return '';
    }
  }, []);

  const releaseModel = useCallback(async () => {
    console.log('[WHISPER] releaseModel llamado');
    if (realtimeRef.current) {
      await realtimeRef.current.stop();
      realtimeRef.current = null;
    }
    if (contextRef.current) {
      await contextRef.current.release();
      contextRef.current = null;
      setState('unloaded');
      console.log('[WHISPER] Modelo liberado');
    }
  }, []);

  return {
    state,
    error,
    loadModel,
    startRecording,
    stopAndTranscribe,
    releaseModel,
    liveText,
    isReady: state === 'ready',
    isRecording: state === 'recording',
    isTranscribing: state === 'transcribing',
  };
}
