import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { mmkvStorage } from './mmkvStorage';

type ModelStatus = 'not_downloaded' | 'downloading' | 'ready' | 'error';

interface AppState {
  // Whisper model
  whisperModelStatus: ModelStatus;
  whisperModelPath: string | null;
  whisperDownloadProgress: number;
  setWhisperModelStatus: (status: ModelStatus) => void;
  setWhisperModelPath: (path: string | null) => void;
  setWhisperDownloadProgress: (progress: number) => void;

  // LLM model
  llmModelStatus: ModelStatus;
  llmModelPath: string | null;
  llmDownloadProgress: number;
  setLlmModelStatus: (status: ModelStatus) => void;
  setLlmModelPath: (path: string | null) => void;
  setLlmDownloadProgress: (progress: number) => void;

  // Custom system prompt
  customSystemPrompt: string | null;
  setCustomSystemPrompt: (prompt: string | null) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      whisperModelStatus: 'not_downloaded',
      whisperModelPath: null,
      whisperDownloadProgress: 0,
      setWhisperModelStatus: (status) => set({ whisperModelStatus: status }),
      setWhisperModelPath: (path) => set({ whisperModelPath: path }),
      setWhisperDownloadProgress: (progress) => set({ whisperDownloadProgress: progress }),

      llmModelStatus: 'not_downloaded',
      llmModelPath: null,
      llmDownloadProgress: 0,
      setLlmModelStatus: (status) => set({ llmModelStatus: status }),
      setLlmModelPath: (path) => set({ llmModelPath: path }),
      setLlmDownloadProgress: (progress) => set({ llmDownloadProgress: progress }),

      customSystemPrompt: null,
      setCustomSystemPrompt: (prompt) => set({ customSystemPrompt: prompt }),
    }),
    {
      name: 'app-store',
      storage: createJSONStorage(() => mmkvStorage),
      partialize: (state) => ({
        whisperModelStatus: state.whisperModelStatus === 'downloading' ? 'not_downloaded' : state.whisperModelStatus,
        whisperModelPath: state.whisperModelPath,
        llmModelStatus: state.llmModelStatus === 'downloading' ? 'not_downloaded' : state.llmModelStatus,
        llmModelPath: state.llmModelPath,
        customSystemPrompt: state.customSystemPrompt,
      }),
    }
  )
);
