import * as FileSystem from 'expo-file-system/legacy';

const LLM_MODEL_URL =
  'https://huggingface.co/hugging-quants/Llama-3.2-1B-Instruct-Q4_K_M-GGUF/resolve/main/llama-3.2-1b-instruct-q4_k_m.gguf';
const LLM_MODEL_FILENAME = 'llama-3.2-1b-instruct-q4_k_m.gguf';

export function getLlmModelDir(): string {
  return `${FileSystem.documentDirectory}models/`;
}

export function getLlmModelPath(): string {
  return `${getLlmModelDir()}${LLM_MODEL_FILENAME}`;
}

export async function isLlmModelDownloaded(): Promise<boolean> {
  const info = await FileSystem.getInfoAsync(getLlmModelPath());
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

  const modelPath = getLlmModelPath();

  const fileInfo = await FileSystem.getInfoAsync(modelPath);
  if (fileInfo.exists) {
    onProgress(1);
    return modelPath;
  }

  const downloadResumable = FileSystem.createDownloadResumable(
    LLM_MODEL_URL,
    modelPath,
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
  const path = getLlmModelPath();
  const info = await FileSystem.getInfoAsync(path);
  if (info.exists) {
    await FileSystem.deleteAsync(path);
  }
}
