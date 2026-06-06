import { Injectable } from '@nestjs/common';
import { EmotionTrendAgent } from '../guardrails/emotion-trend.agent';
import { RepetitionDetector } from '../guardrails/repetition.detector';
import { CoreActionAgent } from '../agent/core-action.agent';

// Import new Trustloop 2.0 Agents
import { CustomerTrustAgent, TrustInputs } from '../trust/customer-trust.agent';
import { EscalationPredictorAgent, EscalationInputs } from '../prediction/escalation-predictor.agent';
import { RootCauseAgent, IssueType } from '../classification/root-cause.agent';
import { RecoveryAgent, RecoveryAction } from '../recovery/recovery.agent';
import { CustomerPriorityAgent, PriorityOutputs } from '../customer/customer-priority.agent';
import { IdentityResolverAgent, ResolvedIdentity } from '../customer/identity-resolver.agent';
import { FraudRiskAgent, FraudInputs } from '../fraud/fraud-risk.agent';
import { AnalyticsService, CustomerTwinState } from '../analytics/analytics.service';
import { ResolutionPlanner, ResolutionPlan } from '../agent/resolution-planner.service';

export interface SessionState {
  conversationId: string;
  userId: string; // resolved customer ID
  platform: 'AMAZON' | 'FLIPKART' | 'MYNTRA' | 'MEESHO' | 'UNKNOWN';
  orderId: string;
  history: Array<{ sender: 'USER' | 'SYSTEM' | 'SUPERVISOR'; text: string; timestamp: Date }>;
  vectors: number[][];
  riskScores: number[]; // 3-turn sliding window
  logisticLogs: string;
  humanAgentOnline: boolean;
  recoveryTriggered: boolean; // flag if recovery coupon/replacement has been issued once
}

@Injectable()
export class TrustloopDecisionRouter {
  private sessionCache: Record<string, SessionState> = {};

  constructor(
    private readonly emotionTrendAgent: EmotionTrendAgent,
    private readonly repetitionDetector: RepetitionDetector,
    private readonly coreExecutionAgent: CoreActionAgent,
    
    // New agents injection
    private readonly trustAgent: CustomerTrustAgent,
    private readonly predictorAgent: EscalationPredictorAgent,
    private readonly rootCauseAgent: RootCauseAgent,
    private readonly recoveryAgent: RecoveryAgent,
    private readonly priorityAgent: CustomerPriorityAgent,
    private readonly identityResolver: IdentityResolverAgent,
    private readonly fraudAgent: FraudRiskAgent,
    private readonly analyticsService: AnalyticsService,
    private readonly planner: ResolutionPlanner,
  ) {}

  getSession(conversationId: string): SessionState {
    if (!this.sessionCache[conversationId]) {
      this.sessionCache[conversationId] = {
        conversationId,
        userId: 'DEMO_USER_1', // default, resolves dynamically in identity resolver
        platform: 'UNKNOWN',
        orderId: 'UNKNOWN',
        history: [],
        vectors: [],
        riskScores: [],
        logisticLogs: 'No logs sync completed',
        humanAgentOnline: true,
        recoveryTriggered: false
      };
    }
    return this.sessionCache[conversationId];
  }

  saveSession(conversationId: string, state: SessionState) {
    this.sessionCache[conversationId] = state;
  }

  clearSession(conversationId: string) {
    delete this.sessionCache[conversationId];
  }

  async orchestrateRequest(conversationId: string, userMessage: string, forceHumanOnline = true) {
    const state = this.getSession(conversationId);
    state.humanAgentOnline = forceHumanOnline;

    // 1. Cross-Channel Identity Resolver
    const identity: ResolvedIdentity = this.identityResolver.resolve(state.orderId);
    state.userId = identity.userId; // Sync user ID

    // 2. Customer Priority Engine
    const priority: PriorityOutputs = this.priorityAgent.resolvePriority(state.userId);
    const isVip = priority.tier === 'VIP' || priority.tier === 'GOLD';

    // 3. Root Cause Classification Agent
    const classification = await this.rootCauseAgent.classify(userMessage);
    const issueType = classification.issueType;

    // 4. Repetition & Structural Loop Interceptor
    const historyTexts = state.history.filter(h => h.sender === 'USER').map(h => h.text);
    const repetitionOutput = await this.repetitionDetector.evaluateSimilarity(userMessage, historyTexts, state.vectors);
    const loopDetected = repetitionOutput.loopDetected;
    const similarityScore = repetitionOutput.maxSimilarity;

    // Save message for future loops check
    state.history.push({ sender: 'USER', text: userMessage, timestamp: new Date() });
    const messageVector = await this.repetitionDetector.generateVector(userMessage);
    state.vectors.push(messageVector);

    // 5. Generative Emotion Trend Detector
    const emotionalDelta = await this.emotionTrendAgent.evaluateTrajectory(state.history);
    const negativeSentiment = Math.max(0, -emotionalDelta); // Map -1.0 frustration to 1.0 negative sentiment

    // 6. Core generative execution layer response and confidence
    const generativeOutput = await this.coreExecutionAgent.generateResponse(userMessage, state.logisticLogs, state.platform);
    
    // Confidence Calibration Override Loop
    let calibratedConf = generativeOutput.confidenceScore;
    let confidenceOverridden = false;
    let overrideReason = '';

    if (calibratedConf >= 0.90 && loopDetected) {
      calibratedConf = 0.50;
      confidenceOverridden = true;
      overrideReason = 'LLM reported high confidence but structural loop was verified.';
    }

    // 7. Escalation Prediction Engine
    const previousEscalations = state.riskScores.filter(s => s >= 75).length;
    const delayDays = state.logisticLogs.toLowerCase().includes('delayed') ? 4 : 0; // Simulate delay
    const predictionInputs: EscalationInputs = {
      conversationLength: state.history.length,
      trustScore: 100, // placeholder, updated next
      sentimentVelocity: negativeSentiment,
      repeatCount: historyTexts.filter(h => h.toLowerCase() === userMessage.toLowerCase()).length,
      delayDays,
      previousEscalations,
      isVip
    };
    let predictorOutput = this.predictorAgent.predict(predictionInputs);

    // 8. Fraud Risk Agent
    const refundFrequency = priority.refundHistory;
    const claimMismatch = state.logisticLogs.toLowerCase().includes('delivered') && userMessage.toLowerCase().includes('not received');
    const fraudInputs: FraudInputs = {
      refundFrequency,
      accountAgeDays: state.userId === 'DEMO_USER_1' ? 15 : 365, // simulated account age
      duplicateClaimsCount: previousEscalations,
      claimMismatch,
      isVip: priority.tier === 'VIP'
    };
    const fraudOutput = this.fraudAgent.evaluateFraudRisk(fraudInputs);

    // 9. Customer Trust Score (CTS) Engine
    const trustInputs: TrustInputs = {
      sentimentTrend: emotionalDelta,
      repetitionScore: similarityScore,
      deliveryDelayDays: delayDays,
      unresolvedIssues: state.history.filter(h => h.sender === 'USER' && h.text.toLowerCase().includes('not')).length,
      escalationProbability: predictorOutput.probability
    };
    const trustOutput = this.trustAgent.calculateTrust(trustInputs);

    // Feed updated Trust Score back into escalation predictor
    predictionInputs.trustScore = trustOutput.trustScore;
    predictorOutput = this.predictorAgent.predict(predictionInputs);

    // 10. Update executive statistics
    this.analyticsService.updateAverageTrust(trustOutput.trustScore);
    if (state.platform !== 'UNKNOWN') {
      this.analyticsService.updatePlatformHeatmap(state.platform, trustOutput.trustScore);
    }

    // 11. Customer Digital Twin State Machine
    const digitalTwin: CustomerTwinState = this.analyticsService.updateTwin(state.userId, {
      trustScore: trustOutput.trustScore,
      escalationRisk: predictorOutput.probability,
      issueType
    });

    // 12. Explainable AI: RiskExplanationBuilder (reconstruct metrics)
    const currentRisk = Math.min(100, Math.max(0, Math.round(
      (loopDetected ? 45 : 0) +
      (negativeSentiment * 45) +
      ((1 - calibratedConf) * 35)
    )));

    // Record risk scores in sliding window list
    state.riskScores.unshift(currentRisk);
    if (state.riskScores.length > 3) {
      state.riskScores.pop();
    }
    const cumulativeAverageRisk = Math.round(
      state.riskScores.reduce((sum, val) => sum + val, 0) / state.riskScores.length
    );

    // Risk Explanation reasons
    const riskReasons = [
      { factor: 'Repetition', impact: loopDetected ? 45 : Math.round(similarityScore * 20) },
      { factor: 'Frustration', impact: Math.round(negativeSentiment * 45) },
      { factor: 'Uncertainty', impact: Math.round((1 - calibratedConf) * 35) }
    ].filter(r => r.impact > 0);

    // 13. Agentic Resolution Planner
    const resolutionPlan: ResolutionPlan = this.planner.generatePlan(issueType);

    // 14. Decision & Routing Logic (Upgrade)
    let action: 'RESPOND' | 'CLARIFY' | 'RECOVER' | 'ESCALATE' = 'RESPOND';
    let systemMessage = '';
    let recoveryAction: RecoveryAction = { action: 'NONE', value: '' };

    // Set escalation threshold (Loyalty Adjustment: VIP gets -20 threshold)
    const defaultEscalationThreshold = 75;
    const adjustedEscalationThreshold = defaultEscalationThreshold + priority.escalationThresholdAdjustment;

    const riskEscalated = cumulativeAverageRisk >= adjustedEscalationThreshold;
    const probabilityEscalated = predictorOutput.probability >= 0.70;
    const fraudBlocked = fraudOutput.isHighRisk;

    if (fraudBlocked) {
      action = 'ESCALATE';
      systemMessage = `🛡️ [Fraud Alert Escalation]: Mismatch detected on account logs. Transferring to verification desk.`;
    } else if (riskEscalated || probabilityEscalated) {
      // Escalation triggered! Evolve with Recovery Layer
      if (!state.recoveryTriggered && issueType !== IssueType.UNKNOWN) {
        // Trigger Autonomous Recovery Planner (COUPON, REPLACEMENT, or REFUND_TICKET)
        action = 'RECOVER';
        recoveryAction = this.recoveryAgent.formulateRecovery(issueType);
        
        state.recoveryTriggered = true;
        this.analyticsService.incrementRecovery(recoveryAction.action);

        systemMessage = `🛠️ [Autonomous Recovery Triggered]: We noticed your issue (${issueType}). To make things right, we have applied a recovery solution: ${recoveryAction.value}. Is there anything else you'd like to check?`;
      } else {
        // Already triggered once, or unknown issue, escalate to supervisor
        action = 'ESCALATE';
        if (!state.humanAgentOnline) {
          systemMessage = `All live channels are closed at this time. Trustloop has compiled an encrypted summary log of this session and generated an internal priority ticket so an expert can contact you directly via email.`;
        } else {
          systemMessage = `I see we are still experiencing difficulty resolving your issue. Connecting you to an internal platform supervisor immediately.`;
        }
      }
    } else if (calibratedConf < 0.65 || state.platform === 'UNKNOWN') {
      action = 'CLARIFY';
      systemMessage = `I found multiple orders associated with your profile. Could you clarify the platform or provide the order ID?`;
    } else {
      action = 'RESPOND';
      systemMessage = generativeOutput.answer;
    }

    // Add bot response to history
    state.history.push({ 
      sender: action === 'ESCALATE' && state.humanAgentOnline ? 'SUPERVISOR' : 'SYSTEM', 
      text: systemMessage, 
      timestamp: new Date() 
    });

    this.saveSession(conversationId, state);

    return {
      action,
      payload: {
        systemMessage,
        diagnostics: {
          loopDetected,
          similarityScore: Math.round(similarityScore * 100) / 100,
          emotionalDelta: Math.round(emotionalDelta * 100) / 100,
          rawLlmConfidence: generativeOutput.confidenceScore,
          calibratedConfidence: calibratedConf,
          confidenceOverridden,
          overrideReason,
          currentRisk,
          riskWindow: [...state.riskScores],
          cumulativeAverageRisk,
          humanAgentOnline: state.humanAgentOnline,
          platform: state.platform,
          orderId: state.orderId,
          recoveryTriggered: state.recoveryTriggered,
          
          // Trustloop 2.0 diagnostics payload
          trustScore: trustOutput.trustScore,
          trustLevel: trustOutput.trustLevel,
          escalationProbability: predictorOutput.probability,
          issueType,
          customerTier: priority.tier,
          customerSpend: priority.totalSpend,
          customerRefunds: priority.refundHistory,
          fraudRiskScore: fraudOutput.fraudRiskScore,
          fraudExplanations: fraudOutput.explanation,
          riskReasons,
          resolutionSteps: resolutionPlan.steps,
          resolutionActiveIndex: resolutionPlan.currentStepIndex,
          crossChannelTimeline: identity.timeline,
          recoveryAction
        }
      }
    };
  }
}
