import { Injectable } from '@nestjs/common';

export interface PriorityInputs {
  userId: string;
  totalSpend: number;
  ordersCount: number;
  refundHistory: number; // Count of past refunds
  membershipTier?: 'VIP' | 'GOLD' | 'STANDARD';
}

export interface PriorityOutputs {
  tier: 'VIP' | 'GOLD' | 'STANDARD';
  totalSpend: number;
  ordersCount: number;
  refundHistory: number;
  escalationThresholdAdjustment: number; // e.g. -20 for VIP (lower threshold, meaning quicker escalation)
}

@Injectable()
export class CustomerPriorityAgent {
  // Mock customer profile database
  private customerProfiles: Record<string, PriorityInputs> = {
    'VIP_USER_1': {
      userId: 'VIP_USER_1',
      totalSpend: 34500,
      ordersCount: 22,
      refundHistory: 1,
      membershipTier: 'VIP'
    },
    'GOLD_USER_1': {
      userId: 'GOLD_USER_1',
      totalSpend: 12500,
      ordersCount: 8,
      refundHistory: 0,
      membershipTier: 'GOLD'
    },
    'DEMO_USER_1': {
      userId: 'DEMO_USER_1',
      totalSpend: 2300,
      ordersCount: 2,
      refundHistory: 0,
      membershipTier: 'STANDARD'
    }
  };

  resolvePriority(userId: string): PriorityOutputs {
    // Check if profile exists, otherwise seed a standard profile
    const profile = this.customerProfiles[userId] || {
      userId,
      totalSpend: 2500,
      ordersCount: 3,
      refundHistory: 0,
      membershipTier: 'STANDARD'
    };

    let tier: PriorityOutputs['tier'] = 'STANDARD';
    if (profile.membershipTier) {
      tier = profile.membershipTier;
    } else {
      if (profile.totalSpend > 20000 || profile.ordersCount >= 15) {
        tier = 'VIP';
      } else if (profile.totalSpend > 7500 || profile.ordersCount >= 5) {
        tier = 'GOLD';
      }
    }

    let escalationThresholdAdjustment = 0;
    if (tier === 'VIP') {
      escalationThresholdAdjustment = -20; // VIP gets human support much faster
    } else if (tier === 'GOLD') {
      escalationThresholdAdjustment = -10;
    }

    return {
      tier,
      totalSpend: profile.totalSpend,
      ordersCount: profile.ordersCount,
      refundHistory: profile.refundHistory,
      escalationThresholdAdjustment
    };
  }

  // Update profile for custom demo adjustments
  saveProfile(profile: PriorityInputs): PriorityInputs {
    this.customerProfiles[profile.userId] = profile;
    return profile;
  }
}
