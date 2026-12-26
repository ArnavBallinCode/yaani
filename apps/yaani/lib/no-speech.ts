/** Only rule out speech when a whole channel is silent or unusually steady. */
export function hasNoSpeech(samples: Float32Array | Int16Array, sampleRate: number, padded = false): boolean {
  if (!samples.length || !Number.isInteger(sampleRate) || sampleRate < 8_000 || sampleRate > 192_000) return false;
  // MediaRecorder can end with a click or a partly empty codec frame. Still check the
  // last 25 ms for a rise in power so a short word at the end is never trimmed away.
  const longEnough = samples.length >= sampleRate * 0.6;
  const tail = padded && longEnough ? Math.round(sampleRate * 0.025) : 0;
  const length = samples.length - tail;
  const windows = Math.max(1, Math.floor(length / Math.max(800, sampleRate / 20)));
  let minPower = Infinity, maxPower = 0, minChange = Infinity, maxChange = 0;
  let sum = 0, squares = 0;
  for (let w = 0; w < windows; w++) {
    const start = Math.floor(w * length / windows);
    const end = Math.floor((w + 1) * length / windows);
    let power = 0, change = 0;
    for (let i = start; i < end; i++) {
      const sample = samples[i]!;
      power += sample * sample;
      // A change in pitch can be audible even when the volume is constant.
      if (i > start) change += (sample - samples[i - 1]!) ** 2;
    }
    power /= end - start;
    change /= end - start;
    sum += power;
    squares += power * power;
    minPower = Math.min(minPower, power);
    maxPower = Math.max(maxPower, power);
    minChange = Math.min(minChange, change);
    maxChange = Math.max(maxChange, change);
  }
  if (tail) {
    let last = 0;
    for (let i = length; i < samples.length; i++) last += samples[i]! ** 2;
    maxPower = Math.max(maxPower, last / tail);
  }
  if (maxPower < 1e-16) return true; // Decoders can leave tiny residuals on digital silence.
  // Require 600 ms of steady sound. The extrema protect brief words and the 6% limit
  // on the standard deviation of power protects quiet, gently modulated speech.
  const mean = sum / windows;
  const variance = squares / windows - mean ** 2;
  return longEnough && maxPower <= minPower * 1.5
    && maxChange <= minChange * 1.8 && variance <= (mean * 0.06) ** 2;
}

/** Inspect only complete PCM16 WAVs. Leave unknown containers and encodings to the recogniser. */
export async function wavHasNoSpeech(audio: Blob): Promise<boolean> {
  if (!/^audio\/(?:wav|wave|x-wav|vnd\.wave)(?:;|$)/i.test(audio.type) || audio.size < 44) return false;
  const bytes = await audio.arrayBuffer();
  const view = new DataView(bytes);
  const tag = (at: number) => String.fromCharCode(...new Uint8Array(bytes, at, 4));
  const u16 = (at: number) => view.getUint16(at, true);
  const u32 = (at: number) => view.getUint32(at, true);
  if (tag(0) !== "RIFF" || u32(4) !== bytes.byteLength - 8 || tag(8) !== "WAVE") return false;

  let rate = 0, channels = 0;
  let pcm: DataView | undefined;
  for (let i = 12; i < bytes.byteLength;) {
    if (i + 8 > bytes.byteLength) return false;
    const length = u32(i + 4);
    const start = i + 8;
    const next = start + length + (length % 2); // RIFF pads odd-sized metadata chunks.
    if (next > bytes.byteLength) return false;
    const kind = tag(i);
    if (kind === "fmt ") {
      const basic = length === 16 || (length === 18 && u16(start + 16) === 0);
      if (channels || !basic || u16(start) !== 1 || u16(start + 14) !== 16) return false;
      channels = u16(start + 2);
      rate = u32(start + 4);
      if ((channels !== 1 && channels !== 2) || u16(start + 12) !== channels * 2 || u32(start + 8) !== rate * channels * 2) return false;
    } else if (kind === "data") {
      if (!channels || pcm || !length || length % (2 * channels)) return false;
      pcm = new DataView(bytes, start, length);
    }
    i = next;
  }
  if (!pcm) return false;
  const samples = new Int16Array(pcm.byteLength / (2 * channels));
  for (let ch = 0; ch < channels; ch++) {
    for (let i = 0; i < samples.length; i++) samples[i] = pcm.getInt16((i * channels + ch) * 2, true);
    if (!hasNoSpeech(samples, rate)) return false;
  }
  return true;
}
