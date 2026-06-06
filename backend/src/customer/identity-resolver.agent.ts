import { Injectable } from '@nestjs/common';

export interface TimelineEvent {
  channel: 'EMAIL' | 'WHATSAPP' | 'CHATBOT' | 'SMS';
  timestamp: string;
  sender: 'USER' | 'SYSTEM';
  text: string;
}

export interface ResolvedIdentity {
  userId: string;
  email: string;
  phone: string;
  timeline: TimelineEvent[];
}

@Injectable()
export class IdentityResolverAgent {
  // Mock cross-channel identity database
  private identities: Record<string, ResolvedIdentity> = {
    'AMZ-40392': {
      userId: 'VIP_USER_1',
      email: 'vip.customer@example.com',
      phone: '+919988776655',
      timeline: [
        { channel: 'EMAIL', timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), sender: 'USER', text: 'Hi, I received an email confirmation for AMZ-40392. Just checking when it ships.' },
        { channel: 'EMAIL', timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), sender: 'SYSTEM', text: 'Your order AMZ-40392 has been packed and handed over to carrier.' },
        { channel: 'WHATSAPP', timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), sender: 'USER', text: 'Where is my Sony headphone now? AWB says it is in Bengaluru Sorting Facility.' },
        { channel: 'WHATSAPP', timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), sender: 'SYSTEM', text: 'Yes, it is currently in transit to Mumbai Sorting Hub.' }
      ]
    },
    'FK-88291': {
      userId: 'GOLD_USER_1',
      email: 'gold.member@example.com',
      phone: '+918877665544',
      timeline: [
        { channel: 'SMS', timestamp: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(), sender: 'SYSTEM', text: 'Flipkart Order FK-88291 is dispatched.' },
        { channel: 'WHATSAPP', timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), sender: 'USER', text: 'Is my Nothing Phone delayed? I see no progress.' }
      ]
    },
    'ME_9921': {
      userId: 'DEMO_USER_1',
      email: 'user.demo@example.com',
      phone: '+917766554433',
      timeline: [
        { channel: 'EMAIL', timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), sender: 'USER', text: 'I bought a handloom saree order ME_9921. Please verify payment.' },
        { channel: 'EMAIL', timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), sender: 'SYSTEM', text: 'Payment confirmed for ME_9921. Order is processing.' }
      ]
    }
  };

  resolve(orderId: string): ResolvedIdentity {
    // If orderId matches mock database, return profile, otherwise return fallback mock
    return this.identities[orderId] || {
      userId: 'DEMO_USER_1',
      email: 'anonymous.user@example.com',
      phone: '+919000000000',
      timeline: [
        { channel: 'SMS', timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), sender: 'SYSTEM', text: 'E-commerce dispatch notification sent.' }
      ]
    };
  }
}
