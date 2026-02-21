import { useState, useRef, useCallback } from 'react';
import {
  initWhisper,
  WhisperContext,
  TranscribeRealtimeHandle,
  TranscribeRealtimeEvent,
} from 'whisper.rn';
import { getWhisperModelPath, isWhisperModelDownloaded } from './whisperService';

type WhisperState = 'unloaded' | 'loading' | 'ready' | 'recording' | 'error';

export function useWhisper() {
  const contextRef = useRef<WhisperContext | null>(null);
  const realtimeRef = useRef<TranscribeRealtimeHandle | null>(null);
  const [state, setState] = useState<WhisperState>('unloaded');
  const [error, setError] = useState<string | null>(null);
  const [liveText, setLiveText] = useState('');
  const [sliceTexts, setSliceTexts] = useState<string[]>([]);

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

  // Iniciar grabacion + transcripcion en tiempo real
  const startRealtimeTranscription = useCallback(async () => {
    const ctx = contextRef.current;
    if (!ctx) {
      console.error('[WHISPER] Contexto es null, no se puede iniciar realtime');
      setError('Whisper no esta cargado');
      return;
    }

    console.log('[WHISPER] Iniciando transcripcion en tiempo real...');
    setState('recording');
    setError(null);
    setLiveText('');
    setSliceTexts([]);

    try {
      const handle = await ctx.transcribeRealtime({
        language: 'es',
        maxLen: 0,
        translate: false,
        realtimeAudioSec: 0, // sin limite
        realtimeAudioSliceSec: 25, // procesar en segmentos de 25s
        realtimeAudioMinSec: 3, // minimo 3s antes de procesar
      });

      console.log('[WHISPER] transcribeRealtime iniciado exitosamente');

      handle.subscribe((event: TranscribeRealtimeEvent) => {
        console.log('[WHISPER-RT] Evento recibido:', JSON.stringify({
          isCapturing: event.isCapturing,
          sliceIndex: event.sliceIndex,
          processTime: event.processTime,
          recordingTime: event.recordingTime,
          code: event.code,
          resultLength: event.data?.result?.length,
          resultText: event.data?.result?.substring(0, 100),
          error: event.error,
        }));

        if (event.data?.result) {
          const text = event.data.result.trim();
          if (text) {
            // Actualizar texto en vivo del slice actual
            setLiveText(text);

            // Si terminó un slice, guardarlo
            if (!event.isCapturing || event.code === 0) {
              setSliceTexts(prev => {
                const updated = [...prev];
                updated[event.sliceIndex] = text;
                return updated;
              });
            }
          }
        }

        if (event.error) {
          console.error('[WHISPER-RT] Error:', event.error);
        }
      });

      realtimeRef.current = handle;
    } catch (e: any) {
      console.error('[WHISPER] Error iniciando realtime:', e);
      setError(`Error grabando: ${e.message}`);
      setState('ready');
    }
  }, []);

  // Detener grabacion y obtener texto final
  const stopRealtimeTranscription = useCallback(async (): Promise<string> => {
    console.log('[WHISPER] Deteniendo transcripcion realtime...');

    if (realtimeRef.current) {
      await realtimeRef.current.stop();
      realtimeRef.current = null;
      console.log('[WHISPER] Realtime detenido');
    }

    setState('ready');

    // Combinar todos los slices
    // sliceTexts tiene el texto completo de cada slice ya procesado
    // liveText tiene el texto del slice actual (posiblemente incompleto)
    const allTexts = [...sliceTexts];
    // Si el liveText no está en los slices, agregarlo
    if (liveText && !allTexts.includes(liveText)) {
      allTexts.push(liveText);
    }

    const finalText = allTexts
      .filter(t => t && t.trim())
      .join(' ')
      .trim();

    console.log('[WHISPER] Texto final combinado, length:', finalText.length, 'texto:', finalText.substring(0, 200));

    return finalText;
  }, [sliceTexts, liveText]);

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

  // Texto completo acumulado (para mostrar en UI)
  const fullTranscription = [...sliceTexts.filter(t => t?.trim()), liveText?.trim()]
    .filter(Boolean)
    .join(' ')
    .trim();

  return {
    state,
    error,
    loadModel,
    startRealtimeTranscription,
    stopRealtimeTranscription,
    releaseModel,
    liveText: fullTranscription,
    isReady: state === 'ready',
    isRecording: state === 'recording',
  };
}
