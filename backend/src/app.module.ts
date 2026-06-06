import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { PlatformIngressParser } from './parser/platform-ingress.parser';
import { EmotionTrendAgent } from './guardrails/emotion-trend.agent';
import { RepetitionDetector } from './guardrails/repetition.detector';
import { CoreActionAgent } from './agent/core-action.agent';
import { TrustloopDecisionRouter } from './router/decision.router';
import { TrackerService } from './tracker/tracker.service';
import { TrackerController } from './tracker/tracker.controller';

// Import Trustloop 2.0 agents
import { CustomerTrustAgent } from './trust/customer-trust.agent';
import { EscalationPredictorAgent } from './prediction/escalation-predictor.agent';
import { RootCauseAgent } from './classification/root-cause.agent';
import { RecoveryAgent } from './recovery/recovery.agent';
import { CustomerPriorityAgent } from './customer/customer-priority.agent';
import { IdentityResolverAgent } from './customer/identity-resolver.agent';
import { FraudRiskAgent } from './fraud/fraud-risk.agent';
import { AnalyticsService } from './analytics/analytics.service';
import { ResolutionPlanner } from './agent/resolution-planner.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
  ],
  controllers: [AppController, TrackerController],
  providers: [
    PlatformIngressParser,
    EmotionTrendAgent,
    RepetitionDetector,
    CoreActionAgent,
    TrustloopDecisionRouter,
    TrackerService,
    
    // Trustloop 2.0 providers
    CustomerTrustAgent,
    EscalationPredictorAgent,
    RootCauseAgent,
    RecoveryAgent,
    CustomerPriorityAgent,
    IdentityResolverAgent,
    FraudRiskAgent,
    AnalyticsService,
    ResolutionPlanner
  ],
})
export class AppModule {}
