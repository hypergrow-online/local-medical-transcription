import { useState, useCallback } from 'react';
import { useLlamaContext } from './LlamaProvider';
import { buildStructurePrompt } from './prompts';
import type { MedicalSectionKey } from '@/types';

type StructuredResult = Partial<Record<MedicalSectionKey, string | null>>;
type ProcessingState = 'idle' | 'processing' | 'done' | 'error';

export function useStructureTranscription() {
  const { context, isReady } = useLlamaContext();
  const [state, setState] = useState<ProcessingState>('idle');
  const [streamingText, setStreamingText] = useState('');
  const [result, setResult] = useState<StructuredResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const structureTranscription = useCallback(
    async (transcription: string): Promise<StructuredResult | null> => {
      if (!context || !isReady) {
        setError('El modelo LLM no esta listo');
        return null;
      }

      setState('processing');
      setStreamingText('');
      setError(null);

      try {
        const prompt = buildStructurePrompt(transcription);

        const completionResult = await context.completion(
          {
            messages: prompt.messages,
            n_predict: 1024,
            temperature: 0.1,
            stop: prompt.stop,
            top_p: 0.9,
          },
          (data: { token: string }) => {
            setStreamingText((prev) => prev + data.token);
          }
        );

        const responseText = completionResult.text.trim();
        let parsed: StructuredResult;

        try {
          const jsonMatch = responseText.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            parsed = JSON.parse(jsonMatch[0]);
          } else {
            throw new Error('No se encontro JSON en la respuesta');
          }
        } catch {
          // Fallback: usar texto crudo como motivo de consulta
          parsed = { motivo_consulta: responseText };
        }

        setResult(parsed);
        setState('done');
        return parsed;
      } catch (e: any) {
        setError(`Error procesando: ${e.message}`);
        setState('error');
        return null;
      }
    },
    [context, isReady]
  );

  const reset = useCallback(() => {
    setState('idle');
    setStreamingText('');
    setResult(null);
    setError(null);
  }, []);

  return {
    state,
    streamingText,
    result,
    error,
    structureTranscription,
    reset,
    isModelReady: isReady,
  };
}
