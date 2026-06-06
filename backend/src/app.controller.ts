import { Controller, Post, Get, Body, BadRequestException } from '@nestjs/common';
import { PlatformIngressParser, normalizeUnicodeText } from './parser/platform-ingress.parser';
import { CoreActionAgent } from './agent/core-action.agent';
import { EmotionTrendAgent } from './guardrails/emotion-trend.agent';
import { TrustloopDecisionRouter } from './router/decision.router';
import { TrackerService } from './tracker/tracker.service';
import { AuditLogger, ConversationAuditLog } from './audit/audit-log.schema';

// Trustloop 2.0 Imports
import { AnalyticsService } from './analytics/analytics.service';
import { CustomerPriorityAgent, PriorityInputs } from './customer/customer-priority.agent';
import { RootCauseAgent } from './classification/root-cause.agent';

@Controller('api/chat')
export class AppController {
  constructor(
    private readonly ingressParser: PlatformIngressParser,
    private readonly coreAgent: CoreActionAgent,
    private readonly emotionAgent: EmotionTrendAgent,
    private readonly decisionRouter: TrustloopDecisionRouter,
    private readonly trackerService: TrackerService,
    
    // Inject Trustloop 2.0 services
    private readonly analyticsService: AnalyticsService,
    private readonly priorityAgent: CustomerPriorityAgent,
    private readonly rootCauseAgent: RootCauseAgent,
  ) {}

  @Post('message')
  async handleMessage(
    @Body() body: { conversationId: string; text: string; humanOnline?: boolean }
  ) {
    const { conversationId, text, humanOnline } = body;
    if (!conversationId || !text) {
      throw new BadRequestException('conversationId and text are required');
    }

    const normalizedText = normalizeUnicodeText(text);

    // Orchestrate through the supervisor decision router
    const result = await this.decisionRouter.orchestrateRequest(
      conversationId,
      normalizedText,
      !!humanOnline
    );

    // Fetch the updated session state to log to MongoDB audit log
    const session = this.decisionRouter.getSession(conversationId);

    // Track exchanges for the audit log
    const exchangesLog = session.history.map(h => ({
      timestamp: h.timestamp,
      sender: h.sender,
      text: h.text,
      computedConfidence: h.sender === 'SYSTEM' ? result.payload.diagnostics.calibratedConfidence : undefined,
    }));

    // Build the MongoDB persistent interaction log
    const auditRecord: ConversationAuditLog = {
      conversationId,
      userId: session.userId,
      exchanges: exchangesLog,
      resolvedPlatformMetadata: {
        inferredPlatform: session.platform,
        extractedOrderId: session.orderId,
        currentTransitHub: session.logisticLogs.includes('Hub') 
          ? session.logisticLogs.split('at the ')[1]?.split(' ')[0] + ' Hub' || 'Unknown Hub'
          : 'Unknown Hub',
        estimatedDelivery: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      },
      finalSystemStatus: result.action === 'ESCALATE' 
        ? (result.payload.systemMessage.includes('degradation') ? 'DEGRADED' : 'ESCALATED') 
        : (result.action === 'CLARIFY' ? 'CLARIFIED' : 'STABLE')
    };

    // Log to audit database
    AuditLogger.logConversation(auditRecord);

    return result;
  }

  @Post('ingress')
  async handleIngress(
    @Body() body: { conversationId: string; rawNotification: string }
  ) {
    const { conversationId, rawNotification } = body;
    if (!conversationId || !rawNotification) {
      throw new BadRequestException('conversationId and rawNotification are required');
    }

    // 1. Run Platform Ingress Parser Agent to extract structured details
    const parsed = await this.ingressParser.parseIncomingNotification(rawNotification);

    // 2. Fetch the session and sync the details
    const session = this.decisionRouter.getSession(conversationId);
    session.platform = parsed.platform;
    session.orderId = parsed.orderId;

    // 3. Search tracking database for this Order ID to pull live tracking records
    let trackingInfo = '';
    const dbOrder = this.trackerService.getOrder(parsed.orderId);
    
    if (dbOrder) {
      session.platform = dbOrder.platform;
      const latestUpdate = dbOrder.trackingHistory[dbOrder.trackingHistory.length - 1];
      trackingInfo = `Order ID ${dbOrder.orderId} for "${dbOrder.productName}" on ${dbOrder.platform}. Status is ${dbOrder.status}. Carrier is ${dbOrder.carrier}. Latest update at ${latestUpdate.location}: "${latestUpdate.description}". Estimated Delivery: ${new Date(dbOrder.estimatedDelivery).toDateString()}`;
    } else {
      trackingInfo = `Order ID ${parsed.orderId} on ${parsed.platform}. Status is SHIPPED. Current location: ${parsed.currentLocation}. Estimated delivery: ${new Date(parsed.eta).toDateString()}. No deeper history found in Database.`;
      
      this.trackerService.saveOrder({
        platform: parsed.platform,
        orderId: parsed.orderId,
        productName: 'E-commerce Item',
        price: 1500,
        status: 'SHIPPED',
        currentLocation: parsed.currentLocation,
        estimatedDelivery: parsed.eta,
        carrier: 'Standard Logistics',
        trackingHistory: [
          { timestamp: new Date().toISOString(), location: parsed.currentLocation, description: 'Dispatched and arrived at transit hub.' }
        ]
      });
    }

    session.logisticLogs = trackingInfo;
    
    session.history.push({
      sender: 'SYSTEM',
      text: `[INGESTED NOTIFICATION]: Platform: ${session.platform} | Order ID: ${session.orderId}. Logistics status synced: ${dbOrder ? 'FOUND' : 'MOCKED'}.`,
      timestamp: new Date()
    });

    // Update Platform Heatmap based on initial load
    this.analyticsService.updatePlatformHeatmap(session.platform, 85);

    this.decisionRouter.saveSession(conversationId, session);

    return {
      success: true,
      parsed,
      syncedLogs: trackingInfo,
      orderFoundInDb: !!dbOrder
    };
  }

  @Post('session/reset')
  resetSession(@Body() body: { conversationId: string }) {
    const { conversationId } = body;
    if (!conversationId) {
      throw new BadRequestException('conversationId is required');
    }
    this.decisionRouter.clearSession(conversationId);
    return { success: true };
  }

  @Get('audit-logs')
  getAuditLogs() {
    return AuditLogger.getLogs();
  }

  @Post('config/apikey')
  setApiKey(@Body() body: { apiKey: string }) {
    const { apiKey } = body;
    
    this.ingressParser.setApiKey(apiKey);
    this.coreAgent.setApiKey(apiKey);
    this.emotionAgent.setApiKey(apiKey);
    this.rootCauseAgent.setApiKey(apiKey);
    
    return { success: true, message: apiKey ? 'API Key configured successfully' : 'Running in Simulation Mode' };
  }

  // --- Trustloop 2.0 REST Endpoints ---

  @Get('analytics')
  getAnalytics() {
    return this.analyticsService.getAnalytics();
  }

  @Post('customer/profile')
  updateCustomerProfile(@Body() profile: PriorityInputs) {
    if (!profile.userId) {
      throw new BadRequestException('userId is required');
    }
    return this.priorityAgent.saveProfile(profile);
  }
}
