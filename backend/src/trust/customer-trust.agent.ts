import { Injectable } from '@nestjs/common';

export interface TrustInputs {
  sentimentTrend: number;          // -1.0 (very frustrated) to 1.0 (happy)
  repetitionScore: number;         // 0.0 to 1.0
  deliveryDelayDays: number;       // days delayed (0+)
  unresolvedIssues: number;        // count of unresolved issues
  escalationProbability: number;   // 0.0 to 1.0
}

export interface TrustOutputs {
  trustScore: number;
  trustLevel: 'HEALTHY' | 'WATCH' | 'RISK' | 'CRITICAL';
}

@Injectable()
export class CustomerTrustAgent {
  calculateTrust(inputs: TrustInputs): TrustOutputs {
    const {
      sentimentTrend,
      repetitionScore,
      deliveryDelayDays,
      unresolvedIssues,
      escalationProbability
    } = inputs;

    // 1. Map frustration risk: sentimentTrend -1.0 -> 100 risk, 1.0 -> 0 risk
    const frustrationRisk = ((1 - sentimentTrend) / 2) * 100;

    // 2. Map repetition risk: 0.0 -> 0 risk, 1.0 -> 100 risk
    const repetitionRisk = repetitionScore * 100;

    // 3. Map delay risk: 0 -> 0 risk, 10+ days -> 100 risk
    const delayRisk = Math.min(10, Math.max(0, deliveryDelayDays)) * 10;

    // 4. Map escalation risk: 0.0 -> 0 risk, 1.0 -> 100 risk
    const escalationRisk = escalationProbability * 100;

    // 5. Map unresolved issue risk: 0 -> 0 risk, 5+ -> 100 risk
    const unresolvedIssueRisk = Math.min(5, unresolvedIssues) * 20;

    // 6. Compute CTS Formula
    const deduction = 
      (frustrationRisk * 0.30) + 
      (repetitionRisk * 0.15) + 
      (delayRisk * 0.25) + 
      (escalationRisk * 0.20) + 
      (unresolvedIssueRisk * 0.10);

    const trustScore = Math.min(100, Math.max(0, Math.round(100 - deduction)));

    // Determine trust band level
    let trustLevel: TrustOutputs['trustLevel'] = 'HEALTHY';
    if (trustScore >= 80) {
      trustLevel = 'HEALTHY';
    } else if (trustScore >= 60) {
      trustLevel = 'WATCH';
    } else if (trustScore >= 40) {
      trustLevel = 'RISK';
    } else {
      trustLevel = 'CRITICAL';
    }

    return {
      trustScore,
      trustLevel
    };
  }
}
