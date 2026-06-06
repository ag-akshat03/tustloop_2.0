import { Injectable } from '@nestjs/common';
import { IssueType } from '../classification/root-cause.agent';

export interface ResolutionPlan {
  issueType: IssueType;
  steps: string[];
  currentStepIndex: number;
}

@Injectable()
export class ResolutionPlanner {
  generatePlan(issueType: IssueType): ResolutionPlan {
    let steps: string[] = [];

    switch (issueType) {
      case IssueType.DELIVERY_DELAY:
        steps = [
          'Verify order identifier in logistics database',
          'Query carrier logistics logs for active AWB',
          'Calculate revised transit routing and ETA',
          'Notify customer of transit delay reason & estimated dispatch'
        ];
        break;
      case IssueType.LOST_PACKAGE:
        steps = [
          'Verify delivery logs vs customer receipt profile',
          'Open investigation ticket with carrier hub',
          'Trigger zero-cost replacement package in system',
          'Send tracking code for replacement package to user'
        ];
        break;
      case IssueType.DAMAGED_PRODUCT:
        steps = [
          'Ingest photo verification upload logs',
          'Verify item returns eligibility threshold',
          'Create pre-paid return shipment label',
          'Raise priority instant refund approval request'
        ];
        break;
      case IssueType.REFUND_DELAY:
        steps = [
          'Verify initial transaction hash in payment gateway',
          'Identify clearing bank delay or failure codes',
          'Expedite refund process via priority override API',
          'Confirm credit transfer success and email user receipt'
        ];
        break;
      case IssueType.PAYMENT_FAILURE:
        steps = [
          'Check shopping cart checkout error logs',
          'Validate double-charge transaction logs',
          'Initiate card reverse payment command',
          'Dispatch checkout recovery compensation coupon'
        ];
        break;
      case IssueType.WRONG_PRODUCT:
        steps = [
          'Check item SKU details of original purchase',
          'Schedule return courier package pickup',
          'Create correct SKU warehouse packing command',
          'Confirm replacement shipment dispatch status'
        ];
        break;
      case IssueType.APP_BUG:
        steps = [
          'Ingest diagnostic user device logs',
          'Log bug report to internal development tracker',
          'Apply flat ₹100 compensation credit to user wallet',
          'Confirm credit balance and notify customer'
        ];
        break;
      case IssueType.AGENT_BEHAVIOR:
        steps = [
          'Scan chat transcripts for semantic policy violations',
          'Flag session ID for agent performance audit review',
          'Generate ₹200 compensatory customer care voucher',
          'Apply apology code and confirm voucher dispatch'
        ];
        break;
      default:
        steps = [
          'Scan session context parameters',
          'Locate Order ID and platform link',
          'Resolve customer profile history timeline',
          'Determine correct automated routing option'
        ];
        break;
    }

    return {
      issueType,
      steps,
      currentStepIndex: 1 // default to step 1 completed, working on step 2
    };
  }
}
