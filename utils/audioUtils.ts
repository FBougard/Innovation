// Utility to convert raw PCM data to a WAV file Blob
export function pcmToWav(pcmData: Float32Array | Int16Array, sampleRate: number = 24000, numChannels: number = 1): Blob {
  const bufferLength = pcmData.length * 2; // 16-bit audio = 2 bytes per sample
  const buffer = new ArrayBuffer(44 + bufferLength);
  const view = new DataView(buffer);

  // RIFF identifier
  writeString(view, 0, 'RIFF');
  // RIFF chunk length
  view.setUint32(4, 36 + bufferLength, true);
  // RIFF type
  writeString(view, 8, 'WAVE');
  // format chunk identifier
  writeString(view, 12, 'fmt ');
  // format chunk length
  view.setUint32(16, 16, true);
  // sample format (raw)
  view.setUint16(20, 1, true);
  // channel count
  view.setUint16(22, numChannels, true);
  // sample rate
  view.setUint32(24, sampleRate, true);
  // byte rate (sample rate * block align)
  view.setUint32(28, sampleRate * numChannels * 2, true);
  // block align (channel count * bytes per sample)
  view.setUint16(32, numChannels * 2, true);
  // bits per sample
  view.setUint16(34, 16, true);
  // data chunk identifier
  writeString(view, 36, 'data');
  // data chunk length
  view.setUint32(40, bufferLength, true);

  // write the PCM samples
  let offset = 44;
  const isFloat32 = pcmData instanceof Float32Array;
  for (let i = 0; i < pcmData.length; i++) {
    // If Float32, clamp and convert to Int16
    let s = pcmData[i];
    if (isFloat32) {
        s = Math.max(-1, Math.min(1, s));
        s = s < 0 ? s * 0x8000 : s * 0x7FFF;
    }
    view.setInt16(offset, s, true);
    offset += 2;
  }

  return new Blob([view], { type: 'audio/wav' });
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

// Helper to decode Base64 to ArrayBuffer -> Int16Array
export function base64ToInt16(base64: string): Int16Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  // Convert Uint8Array to Int16Array (little endian)
  const int16 = new Int16Array(bytes.buffer);
  return int16;
}