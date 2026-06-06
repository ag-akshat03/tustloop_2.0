import { Injectable } from '@nestjs/common';
import { IssueType } from '../classification/root-cause.agent';

export interface RecoveryAction {
  action: 'COUPON' | 'REFUND_TICKET' | 'REPLACEMENT' | 'NONE';
  value: string;
}

@Injectable()
export class RecoveryAgent {
  formulateRecovery(issueType: IssueType): RecoveryAction {
    switch (issueType) {
      case IssueType.DELIVERY_DELAY:
        return {
          action: 'COUPON',
          value: '15% discount coupon generated: TL-TRUST15'
        };
      case IssueType.LOST_PACKAGE:
        return {
          action: 'REPLACEMENT',
          value: 'Replacement request raised: REPL-NEW-PKG'
        };
      case IssueType.DAMAGED_PRODUCT:
        return {
          action: 'REFUND_TICKET',
          value: 'Priority refund ticket raised: REF-DMG-PRIORITY'
        };
      case IssueType.REFUND_DELAY:
        return {
          action: 'REFUND_TICKET',
          value: 'Expedited payment gateway refund processed: REF-EXP-GATEWAY'
        };
      case IssueType.PAYMENT_FAILURE:
        return {
          action: 'COUPON',
          value: '5% checkout recovery coupon: TL-RECOVERY5'
        };
      case IssueType.WRONG_PRODUCT:
        return {
          action: 'REPLACEMENT',
          value: 'Replacement request raised with free return courier pickup: REPL-WRONG-ITEM'
        };
      case IssueType.APP_BUG:
        return {
          action: 'COUPON',
          value: 'Flat ₹100 wallet credit code: TL-GLITCH100'
        };
      case IssueType.AGENT_BEHAVIOR:
        return {
          action: 'COUPON',
          value: '₹200 compensatory gift voucher: TL-SORRY200'
        };
      default:
        return {
          action: 'NONE',
          value: 'No autonomous recovery triggered.'
        };
    }
  }
}
