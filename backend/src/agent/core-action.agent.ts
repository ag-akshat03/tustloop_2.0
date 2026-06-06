import { Injectable } from '@nestjs/common';
import { OpenAI } from 'openai';

@Injectable()
export class CoreActionAgent {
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

  async generateResponse(query: string, context: string, targetPlatform: string): Promise<{ answer: string; confidenceScore: number }> {
    if (this.openai) {
      try {
        const response = await this.openai.chat.completions.create({
          model: "gpt-4o",
          response_format: { type: "json_object" },
          temperature: 0.2,
          messages: [
            {
              role: "system",
              content: `You are a high-performance customer service agent specialized in the ${targetPlatform} domain infrastructure.
              Use the provided tracking logs to answer the customer's request. 
              If the tracking data is missing, conflicting, or out of scope, lower your confidence score below 0.60.
              
              JSON Template Model:
              {
                "answer": "Your customer support message string.",
                "confidenceScore": 0.94
              }`
            },
            { role: "user", content: `Context Logs: ${context} \n User Query: ${query}` }
          ]
        });

        const content = response.choices[0].message.content;
        return JSON.parse(content);
      } catch (err) {
        console.error('OpenAI Core Agent failed, using local simulation:', err);
        return this.generateSimulatedResponse(query, context, targetPlatform);
      }
    } else {
      return this.generateSimulatedResponse(query, context, targetPlatform);
    }
  }

  private generateSimulatedResponse(query: string, context: string, targetPlatform: string): { answer: string; confidenceScore: number } {
    const q = query.toLowerCase();
    
    // Check if context contains valid logs or is empty/missing
    const isContextEmpty = !context || context.includes('No logs sync completed') || context.includes('not found') || context.trim() === '';
    
    if (isContextEmpty) {
      return {
        answer: `I apologize, but I am unable to locate any tracking history or shipment records matching that order identifier in the ${targetPlatform} database. Could you please double-check your order number and try again?`,
        confidenceScore: 0.35 // Missing logs lowers confidence below 0.60
      };
    }

    // Parse the context string back to an object if possible or check keywords
    if (q.includes('refund') || q.includes('cancel') || q.includes('return')) {
      // Return and refund requests might be out of scope for a basic logistics tracking helper, lowering confidence
      return {
        answer: `I see the package is currently in transit. Regarding your request for cancellation/refund, our automated system cannot directly process returns while a package is actively shipped. I will need to transfer you to a supervisor to process a return request.`,
        confidenceScore: 0.55 // Out of scope lowers confidence below 0.60
      };
    }

    if (q.includes('delay') || q.includes('late') || q.includes('stuck') || q.includes('why')) {
      if (context.includes('DELAYED') || context.includes('stuck') || context.includes('weather')) {
        return {
          answer: `I see that your order is currently delayed at the transit hub. According to our latest logs: "${context}". We are working with the carrier to resolve this as quickly as possible.`,
          confidenceScore: 0.88
        };
      } else {
        // Conflicting question: user claims it is delayed but the tracking logs say it's on time or delivered.
        return {
          answer: `According to our logistics database, your package is currently marked as on schedule. However, since you are reporting a delay, there may be a sync discrepancy in our tracking data.`,
          confidenceScore: 0.50 // Conflicting status lowers confidence below 0.60
        };
      }
    }

    if (q.includes('when') || q.includes('date') || q.includes('delivery') || q.includes('status') || q.includes('where')) {
      // Normal delivery status query
      return {
        answer: `Your ${targetPlatform} order status is active. Latest update: ${context}. The estimated delivery date is listed in the logs.`,
        confidenceScore: 0.92
      };
    }

    // Generic response with high confidence if logs are present but query is simple greeting
    if (q.includes('hello') || q.includes('hi ') || q.includes('hey')) {
      return {
        answer: `Hello! I am your ${targetPlatform} post-purchase assistant. I have located your order in our database. How can I help you with your delivery today?`,
        confidenceScore: 0.95
      };
    }

    // Out of scope query
    return {
      answer: `I am trained to assist you with order status, tracking, and delivery issues. For other requests, I'll need to check with a support representative.`,
      confidenceScore: 0.58
    };
  }
}
