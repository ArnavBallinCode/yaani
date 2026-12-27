import { hasNoSpeech } from "@/lib/no-speech";

/** Decode the browser's native recording locally. Send only mono PCM, never container metadata. */
export async function sampleWav(recording: Blob) {
  const rate = 16000;
  const decoded = await new OfflineAudioContext(1, 1, rate).decodeAudioData(await recording.arrayBuffer());
  if (decoded.duration < 5 || decoded.duration > 15) return null;
  const samples = decoded.getChannelData(0);
  if (hasNoSpeech(samples, rate, true)) return null;
  const bytes = new ArrayBuffer(44 + samples.length * 2);
  const out = new DataView(bytes);
  const tag = (offset: number, text: string) => new Uint8Array(bytes).set(new TextEncoder().encode(text), offset);
  tag(0, "RIFF");
  out.setUint32(4, bytes.byteLength - 8, true);
  tag(8, "WAVEfmt ");
  out.setUint32(16, 16, true);
  out.setUint16(20, 1, true);
  out.setUint16(22, 1, true);
  out.setUint32(24, rate, true);
  out.setUint32(28, rate * 2, true);
  out.setUint16(32, 2, true);
  out.setUint16(34, 16, true);
  tag(36, "data");
  out.setUint32(40, bytes.byteLength - 44, true);
  samples.forEach((value, i) => out.setInt16(44 + 2 * i, Math.round(Math.max(-1, Math.min(1, value)) * 32767), true));
  return new Blob([bytes], { type: "audio/wav" });
}
