
import { GoogleGenAI, Type } from "@google/genai";

export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  }

  async suggestEQ(mood: string): Promise<number[] | null> {
    try {
      const prompt = `You are a professional audio engineer. Based on the mood or genre description: "${mood}", suggest a 10-band equalizer configuration.
      The frequencies are: 32Hz, 64Hz, 125Hz, 250Hz, 500Hz, 1kHz, 2kHz, 4kHz, 8kHz, 16kHz.
      Provide the gain values as a JSON array of 10 numbers between -12 and +12.`;

      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              gains: {
                type: Type.ARRAY,
                items: { type: Type.NUMBER },
                description: 'The 10 gain values for the EQ bands.'
              }
            },
            required: ['gains']
          }
        }
      });

      const data = JSON.parse(response.text);
      if (data && Array.isArray(data.gains) && data.gains.length === 10) {
        return data.gains;
      }
      return null;
    } catch (error) {
      console.error("Gemini AI failed:", error);
      return null;
    }
  }
}

export const geminiService = new GeminiService();
