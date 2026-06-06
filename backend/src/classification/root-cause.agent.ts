import { Injectable } from '@nestjs/common';
import { OpenAI } from 'openai';

export enum IssueType {
  DELIVERY_DELAY = 'DELIVERY_DELAY',
  LOST_PACKAGE = 'LOST_PACKAGE',
  DAMAGED_PRODUCT = 'DAMAGED_PRODUCT',
  REFUND_DELAY = 'REFUND_DELAY',
  PAYMENT_FAILURE = 'PAYMENT_FAILURE',
  WRONG_PRODUCT = 'WRONG_PRODUCT',
  APP_BUG = 'APP_BUG',
  AGENT_BEHAVIOR = 'AGENT_BEHAVIOR',
  UNKNOWN = 'UNKNOWN'
}

export interface RootCauseOutput {
  issueType: IssueType;
  confidence: number;
}

@Injectable()
export class RootCauseAgent {
  private openai: OpenAI | null = null;

  constructor() {
    this.initOpenAI();
  }

  private initOpenAI() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (apiKey && apiKey !== 'REPLACE_WITH_YOUR_KEY') {
      this.openai = new OpenAI({ apiKey });
    }
  }

  setApiKey(apiKey: string) {
    if (apiKey) {
      this.openai = new OpenAI({ apiKey });
    } else {
      this.openai = null;
    }
  }

  async classify(query: string): Promise<RootCauseOutput> {
    if (this.openai) {
      try {
        const response = await this.openai.chat.completions.create({
          model: "gpt-4o-mini",
          response_format: { type: "json_object" },
          temperature: 0.0,
          messages: [
            {
              role: "system",
              content: `You are an advanced classification utility. Analyze customer support queries and classify the core issue type.
              Strictly resolve the issueType to exactly one of these tokens: ['DELIVERY_DELAY', 'LOST_PACKAGE', 'DAMAGED_PRODUCT', 'REFUND_DELAY', 'PAYMENT_FAILURE', 'WRONG_PRODUCT', 'APP_BUG', 'AGENT_BEHAVIOR', 'UNKNOWN'].
              Also assign a confidence score between 0.0 and 1.0.
              
              JSON Response Model:
              {
                "issueType": "DELIVERY_DELAY",
                "confidence": 0.95
              }`
            },
            { role: "user", content: query }
          ]
        });

        const content = response.choices[0].message.content;
        return JSON.parse(content) as RootCauseOutput;
      } catch (err) {
        console.error('OpenAI classification failed, running local heuristics:', err);
        return this.classifyLocal(query);
      }
    } else {
      return this.classifyLocal(query);
    }
  }

  private classifyLocal(query: string): RootCauseOutput {
    const q = query.toLowerCase();

    // Map keywords to IssueType
    const mappings: Array<{ keywords: string[]; type: IssueType }> = [
      {
        keywords: ['refund', 'money back', 'refund delay', 'reimbursement', 'repay'],
        type: IssueType.REFUND_DELAY
      },
      {
        keywords: ['delay', 'late', 'when will', 'stuck', 'transit', 'tracking status', 'not arrived', 'where is my'],
        type: IssueType.DELIVERY_DELAY
      },
      {
        keywords: ['never received', 'not delivered', 'lost', 'missing', 'stolen', 'didn\'t get'],
        type: IssueType.LOST_PACKAGE
      },
      {
        keywords: ['damaged', 'broken', 'torn', 'cracked', 'shattered', 'scratched', 'destroyed', 'defect'],
        type: IssueType.DAMAGED_PRODUCT
      },
      {
        keywords: ['payment', 'failed', 'charged twice', 'debit', 'checkout', 'transaction'],
        type: IssueType.PAYMENT_FAILURE
      },
      {
        keywords: ['wrong', 'different', 'incorrect', 'mismatch', 'size fits', 'fake'],
        type: IssueType.WRONG_PRODUCT
      },
      {
        keywords: ['app', 'bug', 'crash', 'error', 'not working', 'site', 'website', 'glitch'],
        type: IssueType.APP_BUG
      },
      {
        keywords: ['agent', 'rude', 'rudeness', 'support behavior', 'worst support', 'stupid bot', 'human'],
        type: IssueType.AGENT_BEHAVIOR
      }
    ];

    for (const mapping of mappings) {
      for (const kw of mapping.keywords) {
        if (q.includes(kw)) {
          // Calculate a simple match confidence
          const matchRatio = kw.length / q.length;
          const confidence = Math.min(0.95, Math.max(0.60, 0.70 + matchRatio));
          return {
            issueType: mapping.type,
            confidence: Math.round(confidence * 100) / 100
          };
        }
      }
    }

    return {
      issueType: IssueType.UNKNOWN,
      confidence: 0.50
    };
  }
}
