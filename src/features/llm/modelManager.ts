import * as FileSystem from 'expo-file-system/legacy';

const LLM_MODEL_URL =
  'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf';
const LLM_MODEL_FILENAME = 'qwen2.5-1.5b-instruct-q4_k_m.gguf';
const OLD_LLM_MODEL_FILENAMES = [
  'llama-3.2-1b-instruct-q4_k_m.gguf',
  'qwen2.5-3b-instruct-q4_k_m.gguf',
];

export function getLlmModelDir(): string {
  return `${FileSystem.documentDirectory}models/`;
}

// URI con file:// para expo-file-system
export function getLlmModelUri(): string {
  return `${getLlmModelDir()}${LLM_MODEL_FILENAME}`;
}

// Ruta nativa sin file:// para llama.rn (Java)
export function getLlmModelPath(): string {
  return getLlmModelUri().replace(/^file:\/\//, '');
}

export async function isLlmModelDownloaded(): Promise<boolean> {
  const info = await FileSystem.getInfoAsync(getLlmModelUri());
  return info.exists;
}

export async function downloadLlmModel(
  onProgress: (progress: number) => void
): Promise<string> {
  const modelDir = getLlmModelDir();
  const dirInfo = await FileSystem.getInfoAsync(modelDir);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(modelDir, { intermediates: true });
  }

  const modelUri = getLlmModelUri();

  const fileInfo = await FileSystem.getInfoAsync(modelUri);
  if (fileInfo.exists) {
    onProgress(1);
    return modelUri;
  }

  const downloadResumable = FileSystem.createDownloadResumable(
    LLM_MODEL_URL,
    modelUri,
    {},
    (downloadProgress) => {
      const progress =
        downloadProgress.totalBytesWritten /
        downloadProgress.totalBytesExpectedToWrite;
      onProgress(progress);
    }
  );

  const result = await downloadResumable.downloadAsync();
  if (!result?.uri) {
    throw new Error('La descarga del modelo LLM fallo');
  }

  return result.uri;
}

export async function deleteLlmModel(): Promise<void> {
  const uri = getLlmModelUri();
  const info = await FileSystem.getInfoAsync(uri);
  if (info.exists) {
    await FileSystem.deleteAsync(uri);
  }
}

export async function deleteOldLlmModel(): Promise<boolean> {
  let deleted = false;
  for (const filename of OLD_LLM_MODEL_FILENAMES) {
    const oldUri = `${getLlmModelDir()}${filename}`;
    const info = await FileSystem.getInfoAsync(oldUri);
    if (info.exists) {
      await FileSystem.deleteAsync(oldUri);
      deleted = true;
    }
  }
  return deleted;
}
