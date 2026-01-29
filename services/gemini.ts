import { GoogleGenAI, Modality } from "@google/genai";
import { ProjectSettings, Segment, VoiceGender } from "../types";
import { base64ToInt16, pcmToWav } from "../utils/audioUtils";

const API_KEY = process.env.API_KEY || '';

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: API_KEY });

// Constants for Models
const TEXT_MODEL = 'gemini-3-flash-preview';
const TTS_MODEL = 'gemini-2.5-flash-preview-tts';

// Voice Mapping
const VOICE_MAP = {
  [VoiceGender.MALE]: 'Puck', // or Fenrir, Zephyr
  [VoiceGender.FEMALE]: 'Kore', // or Aoede
};

export const generateScript = async (
  settings: ProjectSettings,
  segments: Segment[]
): Promise<string> => {
  if (!API_KEY) throw new Error("API Key is missing");

  const segmentsText = segments
    .map((s, i) => `Segment ${i + 1} (${s.start} - ${s.end}): ${s.keywords}`)
    .join('\n');

  const prompt = `
    ROLE: You are a professional audiovisual production assistant specialized in creating narrations for AI app demos, business training, and corporate content.
    
    TASK: Generate a FINAL NARRATION SCRIPT based on the provided keywords and strict time segments.
    
    CONTEXT:
    - Video Type: ${settings.videoType}
    - Target Audience: ${settings.targetAudience}
    - Language: ${settings.language}
    - Tone/Style: ${settings.voiceStyle}
    
    SEGMENTS:
    ${segmentsText}
    
    INSTRUCTIONS:
    1. Transform keywords into fluid, professional spoken text.
    2. Adapt vocabulary and tone to the target audience.
    3. STRICTLY adjust the length of the text to fit the duration of each segment (approx. 130-150 words per minute).
    4. Use natural phrasing suitable for oral narration.
    5. Add [short pause] indications if useful for timing, but keep them minimal.
    6. OUTPUT FORMAT: Just the raw script text, separated by empty lines for each segment. Do not include "Segment 1:" labels or timestamps in the final spoken output text. Do not include any intro or outro text outside the script.
  `;

  try {
    const response = await ai.models.generateContent({
      model: TEXT_MODEL,
      contents: prompt,
    });
    return response.text || "Error generating script.";
  } catch (error) {
    console.error("Text Generation Error:", error);
    throw new Error("Failed to generate script. Please check your API key and try again.");
  }
};

export const generateAudio = async (
  script: string,
  settings: ProjectSettings
): Promise<Blob> => {
  if (!API_KEY) throw new Error("API Key is missing");

  const voiceName = VOICE_MAP[settings.voiceGender];

  // We add a system instruction to guide the TTS style/tone if possible, 
  // though gemini-2.5-flash-preview-tts primarily relies on the input text and voice config.
  // We can prepend a style cue to the text if needed, but the prompt handles the script style.

  try {
    const response = await ai.models.generateContent({
      model: TTS_MODEL,
      contents: {
        parts: [{ text: script }],
      },
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voiceName },
          },
        },
      },
    });

    const audioBase64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!audioBase64) {
      throw new Error("No audio data returned from API.");
    }

    const pcmData = base64ToInt16(audioBase64);
    // Gemini TTS usually outputs 24kHz mono
    const wavBlob = pcmToWav(pcmData, 24000, 1);
    
    return wavBlob;

  } catch (error) {
    console.error("Audio Generation Error:", error);
    throw new Error("Failed to generate audio.");
  }
};
