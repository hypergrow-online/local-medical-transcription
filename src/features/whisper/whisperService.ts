import * as FileSystem from 'expo-file-system/legacy';

const WHISPER_MODEL_URL =
  'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.bin';
const WHISPER_MODEL_FILENAME = 'ggml-small.bin';

export function getWhisperModelDir(): string {
  return `${FileSystem.documentDirectory}models/`;
}

export function getWhisperModelPath(): string {
  return `${getWhisperModelDir()}${WHISPER_MODEL_FILENAME}`;
}

export async function isWhisperModelDownloaded(): Promise<boolean> {
  const info = await FileSystem.getInfoAsync(getWhisperModelPath());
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

  const modelPath = getWhisperModelPath();

  const fileInfo = await FileSystem.getInfoAsync(modelPath);
  if (fileInfo.exists) {
    onProgress(1);
    return modelPath;
  }

  const downloadResumable = FileSystem.createDownloadResumable(
    WHISPER_MODEL_URL,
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
    throw new Error('La descarga del modelo Whisper fallo');
  }

  return result.uri;
}

export async function deleteWhisperModel(): Promise<void> {
  const path = getWhisperModelPath();
  const info = await FileSystem.getInfoAsync(path);
  if (info.exists) {
    await FileSystem.deleteAsync(path);
  }
}
