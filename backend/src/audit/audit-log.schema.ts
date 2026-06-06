import * as fs from 'fs';
import * as path from 'path';

// Schema specification matching Section 3 of the Technical Guide
export interface ConversationAuditLog {
  conversationId: string;
  userId: string;
  exchanges: Array<{
    timestamp: Date;
    sender: 'USER' | 'SYSTEM' | 'SUPERVISOR';
    text: string;
    computedConfidence?: number;
    detectedSentiment?: number;
  }>;
  resolvedPlatformMetadata: {
    inferredPlatform: 'AMAZON' | 'FLIPKART' | 'MYNTRA' | 'MEESHO' | 'UNKNOWN';
    extractedOrderId: string;
    currentTransitHub: string;
    estimatedDelivery: Date;
  };
  finalSystemStatus: 'STABLE' | 'CLARIFIED' | 'ESCALATED' | 'DEGRADED';
  createdAt?: Date;
}

export class AuditLogger {
  private static dbPath = path.join(__dirname, '..', 'audit_logs.json');

  static logConversation(log: ConversationAuditLog) {
    try {
      let logs: ConversationAuditLog[] = [];
      if (fs.existsSync(this.dbPath)) {
        const data = fs.readFileSync(this.dbPath, 'utf8');
        logs = JSON.parse(data);
      }
      
      // Look for existing log to update or insert new one
      const index = logs.findIndex(l => l.conversationId === log.conversationId);
      log.createdAt = log.createdAt || new Date();
      
      if (index !== -1) {
        logs[index] = log;
      } else {
        logs.push(log);
      }
      
      fs.writeFileSync(this.dbPath, JSON.stringify(logs, null, 2), 'utf8');
    } catch (error) {
      console.error('AuditLogger: Failed to write conversation audit log:', error);
    }
  }

  static getLogs(): ConversationAuditLog[] {
    try {
      if (fs.existsSync(this.dbPath)) {
        const data = fs.readFileSync(this.dbPath, 'utf8');
        return JSON.parse(data);
      }
    } catch (error) {
      console.error('AuditLogger: Failed to read conversation audit logs:', error);
    }
    return [];
  }

  static getLog(conversationId: string): ConversationAuditLog | null {
    const logs = this.getLogs();
    return logs.find(l => l.conversationId === conversationId) || null;
  }
}
