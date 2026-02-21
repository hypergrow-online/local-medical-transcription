declare module 'whisper.rn' {
  export interface WhisperContextOptions {
    filePath: string;
    language?: string;
    useCoreML?: boolean;
    useGpu?: boolean;
  }

  export interface TranscribeOptions {
    language?: string;
    maxLen?: number;
    translate?: boolean;
    beamSize?: number;
    bestOf?: number;
    temperature?: number;
    maxThreads?: number;
    offset?: number;
    duration?: number;
    prompt?: string;
  }

  export interface TranscribeRealtimeOptions extends TranscribeOptions {
    realtimeAudioSec?: number;
    realtimeAudioSliceSec?: number;
    realtimeAudioMinSec?: number;
    audioOutputPath?: string;
  }

  export interface TranscribeSegment {
    text: string;
    t0: number;
    t1: number;
  }

  export interface TranscribeResult {
    result: string;
    segments: TranscribeSegment[];
    isAborted: boolean;
    language?: string;
  }

  export interface TranscribeJob {
    stop: () => void;
    promise: Promise<TranscribeResult>;
  }

  export interface TranscribeRealtimeEvent {
    contextId: number;
    jobId: number;
    isCapturing: boolean;
    isStoppedByAction: boolean;
    code: number;
    processTime: number;
    recordingTime: number;
    sliceIndex: number;
    data: TranscribeResult;
    error?: string;
  }

  export interface TranscribeRealtimeHandle {
    stop: () => Promise<void>;
    subscribe: (callback: (event: TranscribeRealtimeEvent) => void) => void;
  }

  export interface WhisperContext {
    id: number;
    gpu: boolean;
    transcribe(audioPath: string, options?: TranscribeOptions): TranscribeJob;
    transcribeRealtime(options?: TranscribeRealtimeOptions): Promise<TranscribeRealtimeHandle>;
    release(): Promise<void>;
  }

  export function initWhisper(options: WhisperContextOptions): Promise<WhisperContext>;
}
