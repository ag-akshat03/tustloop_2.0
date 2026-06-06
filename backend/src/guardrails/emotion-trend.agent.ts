import { Injectable } from '@nestjs/common';
import { OpenAI } from 'openai';

@Injectable()
export class EmotionTrendAgent {
  private openai: OpenAI | null = null;

  constructor() {
    this.initOpenAI();
  }

  private initOpenAI() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (apiKey && apiKey !== 'REPLACE_WITH_YOUR_KEY') {
      this.openai = new OpenAI({ apiKey });
    }
  }

  setApiKey(apiKey: string) {
    if (apiKey) {
      this.openai = new OpenAI({ apiKey });
    } else {
      this.openai = null;
    }
  }

  async evaluateTrajectory(history: Array<{ sender: 'USER' | 'SYSTEM' | 'SUPERVISOR'; text: string }>): Promise<number> {
    if (this.openai && history.length > 0) {
      try {
        const promptPayload = history.map(h => `${h.sender}: ${h.text}`).join('\n');
        
        const evaluation = await this.openai.chat.completions.create({
          model: "gpt-4o-mini",
          response_format: { type: "json_object" },
          temperature: 0.1,
          messages: [
            {
              role: "system",
              content: `Analyze the user's emotional trajectory across this interaction log. 
              Calculate a frustration delta rating score scaling exclusively between -1.0 (indicating rapid escalation toward irritation or severe sarcasm) and 1.0 (indicating stable compliance).
              JSON Response Output Model: { "deltaScore": <number> }`
            },
            { role: "user", content: promptPayload }
          ]
        });

        const content = evaluation.choices[0].message.content;
        const parsedResult = JSON.parse(content);
        return typeof parsedResult.deltaScore === 'number' ? parsedResult.deltaScore : 0.0;
      } catch (err) {
        console.error('OpenAI Emotion analysis failed, using local fallback:', err);
        return this.evaluateLocalFallback(history);
      }
    } else {
      return this.evaluateLocalFallback(history);
    }
  }

  private evaluateLocalFallback(history: Array<{ sender: 'USER' | 'SYSTEM' | 'SUPERVISOR'; text: string }>): number {
    const userExchanges = history.filter(h => h.sender === 'USER');
    if (userExchanges.length === 0) return 1.0; // Stable start

    // Simple keyword frustration score calculation
    const frustrationKeywords = [
      'DELAYED', 'STUCK', 'LATE', 'WHERE IS', 'FRUSTRATED', 'ANNOYED', 'WORST',
      'HELP', 'TERRIBLE', 'BAD', 'USELESS', 'STOP', 'SHIT', 'TRASH', 'GARBAGE',
      'REFUND', 'CANCEL', 'STUPID', 'HORRIBLE', 'COMPLAIN', 'SUPERVISOR', 'HUMAN',
      'AGENT', 'REPRESENTATIVE', 'PERSON', 'SCAM', 'CHEAT', 'LOST'
    ];

    let currentScore = 1.0;
    let turnIndex = 0;

    for (const exchange of userExchanges) {
      const text = exchange.text.toUpperCase();
      let turnFrustration = 0;

      // Caps check (exceeds 4 words and mostly uppercase)
      const words = text.split(/\s+/).filter(w => w.length > 0);
      const capsWords = words.filter(w => /^[A-Z!?.]{2,}$/.test(w));
      if (words.length > 3 && capsWords.length / words.length > 0.6) {
        turnFrustration += 0.3;
      }

      // Punctuation check
      if (text.includes('???') || text.includes('!!!')) {
        turnFrustration += 0.25;
      } else if (text.includes('?') && text.includes('!')) {
        turnFrustration += 0.15;
      }

      // Keyword matches
      for (const kw of frustrationKeywords) {
        if (text.includes(kw)) {
          turnFrustration += 0.2;
        }
      }

      // Limit max turn frustration
      turnFrustration = Math.min(turnFrustration, 0.8);

      // Frustration degrades the emotional score
      // A more recent turn has a stronger effect on the currentScore
      const weight = (turnIndex + 1) / userExchanges.length;
      currentScore -= turnFrustration * weight;
      
      turnIndex++;
    }

    // Clip score between -1.0 and 1.0
    return Math.max(-1.0, Math.min(1.0, currentScore));
  }
}
