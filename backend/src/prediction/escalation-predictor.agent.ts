import { Injectable } from '@nestjs/common';

export interface EscalationInputs {
  conversationLength: number;
  trustScore: number;
  sentimentVelocity: number;      // current frustration level (0 to 1)
  repeatCount: number;
  delayDays: number;
  previousEscalations: number;
  isVip?: boolean;
}

export interface EscalationOutputs {
  probability: number;
  prediction: 'LIKELY_ESCALATION' | 'UNLIKELY_ESCALATION';
}

@Injectable()
export class EscalationPredictorAgent {
  predict(inputs: EscalationInputs): EscalationOutputs {
    const {
      conversationLength,
      trustScore,
      sentimentVelocity,
      repeatCount,
      delayDays,
      previousEscalations,
      isVip = false
    } = inputs;

    // Rule-Based Score calculation specified in Section 2
    // score = repeatCount * 10 + delayDays * 5 + negativeSentiment * 30 + priorEscalations * 15
    const negativeSentiment = sentimentVelocity; // Map sentiment velocity directly
    
    let score = 
      (repeatCount * 10) + 
      (delayDays * 5) + 
      (negativeSentiment * 30) + 
      (previousEscalations * 15);

    // Boost score if VIP, making them more sensitive to escalations
    if (isVip) {
      score += 20;
    }

    // Boost based on conversation length (longer conversations lead to impatience)
    if (conversationLength > 5) {
      score += 10;
    }

    // Boost based on low trust score
    if (trustScore < 50) {
      score += (50 - trustScore);
    }

    // Map score to a probability scale [0.0, 1.0]
    const probability = Math.min(1.0, Math.max(0.0, Math.round((score / 100) * 100) / 100));

    // Threshold 0.70 for LIKELY_ESCALATION
    const prediction = probability >= 0.70 ? 'LIKELY_ESCALATION' : 'UNLIKELY_ESCALATION';

    return {
      probability,
      prediction
    };
  }
}
