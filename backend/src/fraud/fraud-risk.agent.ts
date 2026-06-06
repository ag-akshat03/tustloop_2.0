import { Injectable } from '@nestjs/common';

export interface FraudInputs {
  refundFrequency: number;        // count of prior refunds
  accountAgeDays: number;
  duplicateClaimsCount: number;
  claimMismatch: boolean;
  isVip?: boolean;
}

export interface FraudOutputs {
  fraudRiskScore: number;
  isHighRisk: boolean;
  explanation: string[];
}

@Injectable()
export class FraudRiskAgent {
  evaluateFraudRisk(inputs: FraudInputs): FraudOutputs {
    const {
      refundFrequency,
      accountAgeDays,
      duplicateClaimsCount,
      claimMismatch,
      isVip = false
    } = inputs;

    let score = 0.05; // Base risk
    const explanation: string[] = [];

    // 1. Duplicate claims factor
    if (duplicateClaimsCount > 2) {
      score += 0.40;
      explanation.push(`High number of duplicate claims (${duplicateClaimsCount}) detected.`);
    } else if (duplicateClaimsCount > 0) {
      score += 0.15;
      explanation.push(`Previous claim active on file.`);
    }

    // 2. Refund frequency factor
    if (refundFrequency > 3) {
      score += 0.30;
      explanation.push(`Suspiciously high refund frequency (${refundFrequency} refunds) on account.`);
    } else if (refundFrequency > 1) {
      score += 0.10;
      explanation.push(`Past refunds logged: ${refundFrequency}.`);
    }

    // 3. New Account factor
    if (accountAgeDays < 30) {
      score += 0.15;
      explanation.push('New user account (less than 30 days old).');
    }

    // 4. Mismatch factor
    if (claimMismatch) {
      score += 0.25;
      explanation.push('Logistics status contradicts customer claim (e.g. claims missing but log says delivered).');
    }

    // Trust adjustments
    if (isVip) {
      score -= 0.15;
      explanation.push('Trusted VIP customer status discount applied.');
    }

    // Clip score
    const finalScore = Math.min(1.0, Math.max(0.0, Math.round(score * 100) / 100));
    const isHighRisk = finalScore >= 0.75;

    if (explanation.length === 0) {
      explanation.push('No anomalies detected. Stable account parameters.');
    }

    return {
      fraudRiskScore: finalScore,
      isHighRisk,
      explanation
    };
  }
}
