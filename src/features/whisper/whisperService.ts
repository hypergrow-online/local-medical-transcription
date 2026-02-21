import * as FileSystem from 'expo-file-system/legacy';

const WHISPER_MODEL_URL =
  'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.bin';
const WHISPER_MODEL_FILENAME = 'ggml-small.bin';

export function getWhisperModelDir(): string {
  return `${FileSystem.documentDirectory}models/`;
}

// URI con file:// para expo-file-system
export function getWhisperModelUri(): string {
  return `${getWhisperModelDir()}${WHISPER_MODEL_FILENAME}`;
}

// Ruta nativa sin file:// para whisper.rn (Java FileInputStream)
export function getWhisperModelPath(): string {
  return getWhisperModelUri().replace(/^file:\/\//, '');
}

export async function isWhisperModelDownloaded(): Promise<boolean> {
  const info = await FileSystem.getInfoAsync(getWhisperModelUri());
  return info.exists;
}

export async function downloadWhisperModel(
  onProgress: (progress: number) => void
): Promise<string> {
  const modelDir = getWhisperModelDir();
  const dirInfo = await FileSystem.getInfoAsync(modelDir);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(modelDir, { intermediates: true });
  }

  const modelUri = getWhisperModelUri();

  const fileInfo = await FileSystem.getInfoAsync(modelUri);
  if (fileInfo.exists) {
    onProgress(1);
    return modelUri;
  }

  const downloadResumable = FileSystem.createDownloadResumable(
    WHISPER_MODEL_URL,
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
    throw new Error('La descarga del modelo Whisper fallo');
  }

  return result.uri;
}

export async function deleteWhisperModel(): Promise<void> {
  const uri = getWhisperModelUri();
  const info = await FileSystem.getInfoAsync(uri);
  if (info.exists) {
    await FileSystem.deleteAsync(uri);
  }
}
