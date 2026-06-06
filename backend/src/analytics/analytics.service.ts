import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

export interface AnalyticsData {
  supportCostSaved: number;
  preventedEscalations: number;
  averageTrustScore: number;
  recoverySuccessRate: number;
  churnRisk: number;
  trustHeatmap: {
    AMAZON: number;
    FLIPKART: number;
    MYNTRA: number;
    MEESHO: number;
  };
}

export interface CustomerTwinState {
  userId: string;
  trustScore: number;
  mood: 'HAPPY' | 'CONCERNED' | 'FRUSTRATED' | 'AT_RISK' | 'CHURN';
  escalationRisk: number;
  issueType: string;
}

@Injectable()
export class AnalyticsService {
  private analyticsPath = path.join(__dirname, '..', 'analytics_data.json');
  private twinPath = path.join(__dirname, '..', 'customer_twin_state.json');

  private data: AnalyticsData = {
    supportCostSaved: 125000,
    preventedEscalations: 428,
    averageTrustScore: 81,
    recoverySuccessRate: 72,
    churnRisk: 14,
    trustHeatmap: {
      AMAZON: 88,
      FLIPKART: 81,
      MYNTRA: 78,
      MEESHO: 64
    }
  };

  private twins: Record<string, CustomerTwinState> = {};

  constructor() {
    this.loadData();
  }

  private loadData() {
    try {
      if (fs.existsSync(this.analyticsPath)) {
        const fileContent = fs.readFileSync(this.analyticsPath, 'utf8');
        this.data = JSON.parse(fileContent);
      } else {
        this.saveData();
      }

      if (fs.existsSync(this.twinPath)) {
        const twinContent = fs.readFileSync(this.twinPath, 'utf8');
        this.twins = JSON.parse(twinContent);
      }
    } catch (error) {
      console.error('AnalyticsService: Error loading data:', error);
    }
  }

  private saveData() {
    try {
      fs.writeFileSync(this.analyticsPath, JSON.stringify(this.data, null, 2), 'utf8');
      fs.writeFileSync(this.twinPath, JSON.stringify(this.twins, null, 2), 'utf8');
    } catch (error) {
      console.error('AnalyticsService: Error saving data:', error);
    }
  }

  getAnalytics(): AnalyticsData {
    return this.data;
  }

  incrementRecovery(recoveredAction: string) {
    // Each autonomous recovery saves money (approx ₹350 per ticket) and prevents an escalation
    this.data.supportCostSaved += 350;
    this.data.preventedEscalations += 1;
    this.data.recoverySuccessRate = Math.min(95, Math.round((this.data.recoverySuccessRate * 0.99 + 100 * 0.01) * 10) / 10);
    this.saveData();
  }

  updateAverageTrust(newScore: number) {
    this.data.averageTrustScore = Math.round(
      (this.data.averageTrustScore * 0.95 + newScore * 0.05) * 10
    ) / 10;
    
    // As trust goes up, overall churn risk goes down
    const scoreDiff = newScore - 50;
    this.data.churnRisk = Math.max(2, Math.min(45, Math.round(18 - scoreDiff * 0.15)));
    this.saveData();
  }

  updatePlatformHeatmap(platform: string, newScore: number) {
    const p = platform.toUpperCase();
    if (p in this.data.trustHeatmap) {
      const current = this.data.trustHeatmap[p as keyof AnalyticsData['trustHeatmap']];
      this.data.trustHeatmap[p as keyof AnalyticsData['trustHeatmap']] = Math.round(current * 0.9 + newScore * 0.1);
      this.saveData();
    }
  }

  // Customer Digital Twin State Machine
  getTwin(userId: string): CustomerTwinState {
    if (!this.twins[userId]) {
      this.twins[userId] = {
        userId,
        trustScore: 100,
        mood: 'HAPPY',
        escalationRisk: 0.05,
        issueType: 'NONE'
      };
    }
    return this.twins[userId];
  }

  updateTwin(userId: string, state: Partial<CustomerTwinState>): CustomerTwinState {
    const twin = this.getTwin(userId);
    const updated = { ...twin, ...state };

    // Update Mood state machine logic based on trust score
    let mood: CustomerTwinState['mood'] = 'HAPPY';
    if (updated.trustScore >= 80) {
      mood = 'HAPPY';
    } else if (updated.trustScore >= 60) {
      mood = 'CONCERNED';
    } else if (updated.trustScore >= 40) {
      mood = 'FRUSTRATED';
    } else if (updated.trustScore >= 20) {
      mood = 'AT_RISK';
    } else {
      mood = 'CHURN';
    }

    updated.mood = mood;
    this.twins[userId] = updated;
    this.saveData();
    return updated;
  }
}
