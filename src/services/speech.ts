import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';

/** Voix arabe du téléphone ou du navigateur. Vérifiée une seule fois par lancement. */
let available: Promise<boolean> | null = null;

async function check(): Promise<boolean> {
  try {
    if (Capacitor.isNativePlatform()) {
      const { languages } = await TextToSpeech.getSupportedLanguages();
      return languages.some((l) => /^ar\b/i.test(l.replace('_', '-')));
    }
    if (typeof speechSynthesis === 'undefined') return false;
    const has = () => speechSynthesis.getVoices().some((v) => /^ar\b/i.test(v.lang.replace('_', '-')));
    if (has()) return true;
    // Les voix du navigateur arrivent parfois après coup.
    return await new Promise((resolve) => {
      setTimeout(() => resolve(has()), 1500);
      speechSynthesis.addEventListener?.('voiceschanged', () => resolve(has()), { once: true });
    });
  } catch {
    return false;
  }
}

export const arabicVoiceAvailable = () => (available ??= check());

export async function speakArabic(text: string): Promise<void> {
  try {
    await TextToSpeech.stop();
    await TextToSpeech.speak({ text, lang: 'ar-SA', rate: 0.8 });
  } catch {
    // La voix est une aide : son absence ne bloque pas la leçon.
  }
}
