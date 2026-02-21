import { useState, useCallback } from 'react';
import { useLlamaContext } from './LlamaProvider';
import { buildStructurePrompt } from './prompts';
import { useAppStore } from '@/store/useAppStore';

type ProcessingState = 'idle' | 'processing' | 'done' | 'error';

export function useStructureTranscription() {
  const { getContext, isReady } = useLlamaContext();
  const customSystemPrompt = useAppStore((s) => s.customSystemPrompt);
  const [state, setState] = useState<ProcessingState>('idle');
  const [streamingText, setStreamingText] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const structureTranscription = useCallback(
    async (transcription: string): Promise<string | null> => {
      const ctx = getContext();
      if (!ctx) {
        setError('El modelo LLM no esta listo');
        return null;
      }

      setState('processing');
      setStreamingText('');
      setError(null);

      try {
        const prompt = buildStructurePrompt(transcription, customSystemPrompt);

        const completionResult = await ctx.completion(
          {
            messages: prompt.messages,
            n_predict: 2000,
            temperature: 0.05,
            stop: prompt.stop,
            top_p: 0.85,
            repeat_penalty: 1.1,
          },
          (data: { token: string }) => {
            setStreamingText((prev) => prev + data.token);
          }
        );

        const text = completionResult.text.trim();
        setResult(text);
        setState('done');
        return text;
      } catch (e: any) {
        setError(`Error procesando: ${e.message}`);
        setState('error');
        return null;
      }
    },
    [getContext, customSystemPrompt]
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
