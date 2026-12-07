import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.js';
import { chunkByBytes } from './case-audio.text.js';

/** Google Cloud Text-to-Speech (Chirp 3: HD). 글을 나눠 만든 MP3 조각을 이어 붙여 한 파일로 돌려줌 */
@Injectable()
export class GoogleTts {
  constructor(private readonly config: ConfigService<Env, true>) {}

  isConfigured() {
    return !!this.config.get('GOOGLE_TTS_API_KEY', { infer: true });
  }

  async synthesize(text: string, locale: 'ko'): Promise<Buffer> {
    const key = this.config.get('GOOGLE_TTS_API_KEY', { infer: true });
    if (!key) throw new Error('GOOGLE_TTS_API_KEY가 없습니다');
    const voice = locale === 'ko' ? this.config.get('GOOGLE_TTS_VOICE_KO', { infer: true }) : 'en-US-Chirp3-HD-Aoede';
    const parts: Buffer[] = [];
    for (const chunk of chunkByBytes(text)) {
      const res = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          input: { text: chunk },
          voice: { languageCode: voice.split('-').slice(0, 2).join('-'), name: voice },
          audioConfig: { audioEncoding: 'MP3' },
        }),
        signal: AbortSignal.timeout(60_000),
      });
      if (!res.ok) throw new Error(`Google TTS ${res.status}: ${(await res.text()).slice(0, 300)}`);
      const body = (await res.json()) as { audioContent?: string };
      if (!body.audioContent) throw new Error('Google TTS 응답에 음성이 없습니다');
      parts.push(Buffer.from(body.audioContent, 'base64'));
    }
    return Buffer.concat(parts);
  }
}
