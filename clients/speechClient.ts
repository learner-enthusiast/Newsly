import OpenAI from "openai";

const DEFAULT_SPEECH_MODEL = "gpt-4o-mini-tts";
const DEFAULT_SPEECH_VOICE = "coral";
/** Below the model's input limit, and about three minutes of speech. */
const MAX_SPEECH_CHARS = 3_000;

let client: OpenAI | undefined;

/** Reads text aloud as MP3. */
export async function speak(text: string): Promise<Uint8Array<ArrayBuffer>> {
  client ??= new OpenAI({ timeout: 60_000, maxRetries: 1 });
  const response = await client.audio.speech.create({
    model: process.env.SPEECH_MODEL?.trim() || DEFAULT_SPEECH_MODEL,
    voice: process.env.SPEECH_VOICE?.trim() || DEFAULT_SPEECH_VOICE,
    input: text.slice(0, MAX_SPEECH_CHARS),
    response_format: "mp3",
  });
  return new Uint8Array(await response.arrayBuffer());
}
