import { selectedTrack, trackUrl } from "./music";
import { maxVideoSeconds, videoSeconds, type Soundtrack } from "./invitation";

const rate = 48000;
function wave(buffer: AudioBuffer, duration: number) {
  const channels = buffer.numberOfChannels;
  const frames = Math.min(
    buffer.length,
    Math.ceil(duration * buffer.sampleRate),
  );
  const dataSize = frames * channels * 2;
  const bytes = new ArrayBuffer(44 + dataSize);
  const view = new DataView(bytes);
  const tag = (at: number, value: string) => {
    Array.from(value).forEach((letter, i) =>
      view.setUint8(at + i, letter.charCodeAt(0)),
    );
  };
  tag(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  tag(8, "WAVE");
  tag(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, buffer.sampleRate, true);
  view.setUint32(28, buffer.sampleRate * channels * 2, true);
  view.setUint16(32, channels * 2, true);
  view.setUint16(34, 16, true);
  tag(36, "data");
  view.setUint32(40, dataSize, true);
  for (let ch = 0; ch < channels; ch++) {
    const samples = buffer.getChannelData(ch);
    for (let i = 0; i < frames; i++) {
      const value = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(
        44 + (i * channels + ch) * 2,
        value * (value < 0 ? 32768 : 32767),
        true,
      );
    }
  }
  return new Blob([bytes], { type: "audio/wav" });
}
export async function importSound(file: File): Promise<Soundtrack> {
  const { Input, ALL_FORMATS, BlobSource, AudioBufferSink } = await import(
    "mediabunny"
  );
  const input = new Input({
    source: new BlobSource(file),
    formats: ALL_FORMATS,
  });
  try {
    const track = await input.getPrimaryAudioTrack();
    if (!track) throw Error("no-audio");
    const start = await track.getFirstTimestamp();
    const context = new OfflineAudioContext(2, rate * maxVideoSeconds, rate);
    let end = 0;
    for await (const chunk of new AudioBufferSink(track).buffers(
      start,
      start + maxVideoSeconds,
    )) {
      const at = Math.max(0, chunk.timestamp - start);
      const length = Math.min(chunk.buffer.duration, maxVideoSeconds - at);
      if (length <= 0) continue;
      const source = context.createBufferSource();
      source.buffer = chunk.buffer;
      source.connect(context.destination);
      source.start(at, 0, length);
      end = Math.max(end, at + length);
    }
    if (!end) throw Error("no-audio");
    const rendered = await context.startRendering();
    return { kind: "upload", name: file.name, clip: wave(rendered, end) };
  } finally {
    input.dispose();
  }
}

export async function soundtrackBuffer(
  sound: Soundtrack | undefined,
  length: number,
) {
  if (!sound || sound.kind === "silent") return null;
  const context = new OfflineAudioContext(
    2,
    rate * videoSeconds(length) - 2880,
    rate,
  );
  let clip: Blob;
  if (sound.kind === "upload") clip = sound.clip;
  else {
    const track = selectedTrack(sound);
    if (!track) throw Error("audio");
    const response = await fetch(trackUrl(track));
    if (!response.ok) throw Error("audio");
    clip = await response.blob();
  }
  const decoded = await context.decodeAudioData(await clip.arrayBuffer());
  const source = context.createBufferSource();
  source.buffer = decoded;
  const level = context.createGain();
  source.connect(level).connect(context.destination);
  const end = Math.min(decoded.duration, context.length / rate);
  if (end <= 0) throw Error("audio");
  level.gain.setValueAtTime(1, Math.max(0, end - 0.7));
  level.gain.linearRampToValueAtTime(0, end);
  source.start(0);
  source.stop(end);
  return await context.startRendering();
}

export async function guestSoundtrack(sound: Soundtrack | undefined, length = 20): Promise<string> {
  if (!sound || sound.kind === "silent") return "";
  let clip: Blob;
  const track = selectedTrack(sound);
  if (track) {
    const response = await fetch(trackUrl(track));
    if (!response.ok) throw Error("audio");
    clip = await response.blob();
  } else if (sound.kind === "upload") {
    const buffer = await soundtrackBuffer(sound, length);
    if (!buffer) return "";
    const context = new OfflineAudioContext(1, Math.ceil(Math.min(buffer.duration, 20) * 16000), 16000);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.start();
    clip = wave(await context.startRendering(), 20);
  } else return "";
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(Error("audio"));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(clip);
  });
}
