import React, { createContext, useContext, useRef, useState, useCallback, useEffect } from 'react';
import { initLlama, type LlamaContext } from 'llama.rn';
import { useAppStore } from '@/store/useAppStore';
import { getLlmModelPath, isLlmModelDownloaded } from './modelManager';

type LlamaContextType = {
  context: LlamaContext | null;
  isLoading: boolean;
  isReady: boolean;
  error: string | null;
  loadModel: () => Promise<void>;
  releaseModel: () => Promise<void>;
};

const LlamaCtx = createContext<LlamaContextType>({
  context: null,
  isLoading: false,
  isReady: false,
  error: null,
  loadModel: async () => {},
  releaseModel: async () => {},
});

export function useLlamaContext() {
  return useContext(LlamaCtx);
}

export function LlamaProvider({ children }: { children: React.ReactNode }) {
  const contextRef = useRef<LlamaContext | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const llmModelStatus = useAppStore((s) => s.llmModelStatus);

  const loadModel = useCallback(async () => {
    if (contextRef.current || isLoading) return;

    const downloaded = await isLlmModelDownloaded();
    if (!downloaded) {
      setError('Modelo LLM no descargado. Vaya a Ajustes.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const modelPath = getLlmModelPath();
      const context = await initLlama({
        model: modelPath,
        n_ctx: 2048,
        n_gpu_layers: 0,
        use_mlock: true,
      });
      contextRef.current = context;
      setIsReady(true);
    } catch (e: any) {
      setError(`Error cargando LLM: ${e.message}`);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading]);

  const releaseModel = useCallback(async () => {
    if (contextRef.current) {
      await contextRef.current.release();
      contextRef.current = null;
      setIsReady(false);
    }
  }, []);

  useEffect(() => {
    return () => {
      contextRef.current?.release();
    };
  }, []);

  return (
    <LlamaCtx.Provider
      value={{
        context: contextRef.current,
        isLoading,
        isReady,
        error,
        loadModel,
        releaseModel,
      }}
    >
      {children}
    </LlamaCtx.Provider>
  );
}
