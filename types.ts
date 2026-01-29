export interface Segment {
  id: string;
  start: string;
  end: string;
  keywords: string;
}

export enum VoiceGender {
  MALE = 'Masculine',
  FEMALE = 'Feminine',
}

export enum VoiceStyle {
  PROFESSIONAL = 'Professionnel posé',
  PEDAGOGIC = 'Pédagogique',
  DYNAMIC = 'Dynamique',
  CORPORATE = 'Corporate',
}

export interface ProjectSettings {
  videoType: string;
  targetAudience: string;
  language: string;
  voiceGender: VoiceGender;
  voiceStyle: VoiceStyle;
}

export interface GenerationResult {
  script: string;
  audioBlob: Blob | null;
  audioUrl: string | null;
}

export const DEFAULT_SEGMENT: Segment = {
  id: '1',
  start: '00:00',
  end: '00:15',
  keywords: '',
};

export const DEFAULT_SETTINGS: ProjectSettings = {
  videoType: 'Démo Application IA',
  targetAudience: 'Directeur Innovation',
  language: 'Français',
  voiceGender: VoiceGender.FEMALE,
  voiceStyle: VoiceStyle.PROFESSIONAL,
};