import { Injectable } from '@nestjs/common';
import { OpenAI } from 'openai';

export interface StandardizedOrder {
  platform: 'AMAZON' | 'FLIPKART' | 'MYNTRA' | 'MEESHO' | 'UNKNOWN';
  orderId: string;
  eta: string;
  currentLocation: string;
}

// Normalize mathematical sans-serif/bold/styled Unicode characters back to ASCII
export function normalizeUnicodeText(text: string): string {
  return Array.from(text).map(char => {
    const cp = char.codePointAt(0);
    if (cp === undefined) return char;

    // Mathematical Sans-Serif Capital (120224 to 120249) -> A-Z (65 to 90)
    if (cp >= 120224 && cp <= 120249) {
      return String.fromCharCode(cp - 120224 + 65);
    }
    // Mathematical Sans-Serif Small (120250 to 120275) -> a-z (97 to 122)
    if (cp >= 120250 && cp <= 120275) {
      return String.fromCharCode(cp - 120250 + 97);
    }
    // Mathematical Sans-Serif Bold Capital (120276 to 120301) -> A-Z
    if (cp >= 120276 && cp <= 120301) {
      return String.fromCharCode(cp - 120276 + 65);
    }
    // Mathematical Sans-Serif Bold Small (120302 to 120327) -> a-z
    if (cp >= 120302 && cp <= 120327) {
      return String.fromCharCode(cp - 120302 + 97);
    }
    // Mathematical Bold Capital (119808 to 119833) -> A-Z (65)
    if (cp >= 119808 && cp <= 119833) {
      return String.fromCharCode(cp - 119808 + 65);
    }
    // Mathematical Bold Small (119834 to 119859) -> a-z (97)
    if (cp >= 119834 && cp <= 119859) {
      return String.fromCharCode(cp - 119834 + 97);
    }
    // Mathematical Italic Capital (119860 to 119885) -> A-Z
    if (cp >= 119860 && cp <= 119885) {
      return String.fromCharCode(cp - 119860 + 65);
    }
    // Mathematical Italic Small (119886 to 119911) -> a-z
    if (cp >= 119886 && cp <= 119911) {
      return String.fromCharCode(cp - 119886 + 97);
    }
    // Mathematical Bold Italic Capital (119912 to 119937) -> A-Z
    if (cp >= 119912 && cp <= 119937) {
      return String.fromCharCode(cp - 119912 + 65);
    }
    // Mathematical Bold Italic Small (119938 to 119963) -> a-z
    if (cp >= 119938 && cp <= 119963) {
      return String.fromCharCode(cp - 119938 + 97);
    }

    return char;
  }).join('');
}

@Injectable()
export class PlatformIngressParser {
  private openai: OpenAI | null = null;

  constructor() {
    this.initOpenAI();
  }

  private initOpenAI() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (apiKey && apiKey !== 'REPLACE_WITH_YOUR_KEY') {
      this.openai = new OpenAI({ apiKey });
    } else {
      console.log('PlatformIngressParser: Running in simulator mode (no OpenAI API Key detected).');
    }
  }

  // Allow dynamic API key updates from the frontend/dashboard
  setApiKey(apiKey: string) {
    if (apiKey) {
      this.openai = new OpenAI({ apiKey });
    } else {
      this.openai = null;
    }
  }

  async parseIncomingNotification(rawInput: string): Promise<StandardizedOrder> {
    const normalizedInput = normalizeUnicodeText(rawInput);
    if (this.openai) {
      try {
        const output = await this.openai.chat.completions.create({
          model: "gpt-4o-mini",
          response_format: { type: "json_object" },
          temperature: 0.0,
          messages: [
            {
              role: "system",
              content: `You are an advanced data extraction utility. Analyze text strings from e-commerce notifications. 
              Extract the company platform, identification number, current logistics location, and ETA data.
              Strictly resolve the platform to exactly one of these tokens: ['AMAZON', 'FLIPKART', 'MYNTRA', 'MEESHO', 'UNKNOWN'].
              Note: Ekart belongs to FLIPKART. AWB or tracking IDs are the e-commerce Order IDs in this context.
              
              JSON Template Response:
              {
                "platform": "AMAZON",
                "orderId": "AMZ-40392",
                "eta": "2026-06-12T18:00:00Z",
                "currentLocation": "Delhi Hub"
              }`
            },
            { role: "user", content: normalizedInput }
          ]
        });

        const content = output.choices[0].message.content;
        return JSON.parse(content) as StandardizedOrder;
      } catch (err) {
        console.error('OpenAI Parser failed, using fallback regex:', err);
        return this.parseLocalFallback(normalizedInput);
      }
    } else {
      return this.parseLocalFallback(normalizedInput);
    }
  }

  private parseLocalFallback(normalizedInput: string): StandardizedOrder {
    const text = normalizedInput.toUpperCase();
    
    // 1. Resolve Platform
    let platform: StandardizedOrder['platform'] = 'UNKNOWN';
    if (text.includes('AMAZON') || text.includes('AMZ')) {
      platform = 'AMAZON';
    } else if (text.includes('FLIPKART') || text.includes('FK') || text.includes('EKART')) {
      platform = 'FLIPKART';
    } else if (text.includes('MYNTRA') || text.includes('MYN')) {
      platform = 'MYNTRA';
    } else if (text.includes('MEESHO') || text.includes('ME_') || text.includes('MEES') || text.includes('SHADOWFAX')) {
      platform = 'MEESHO';
    }

    // 2. Resolve Order ID / AWB
    let orderId = '';
    const patterns = [
      /(AMZ-\d+)/i,
      /(FK-\d+)/i,
      /(MYN-\d+)/i,
      /(ME_\d+)/i,
      /(FMPP\d+)/i,          // Ekart tracking format (FMPP...)
      /(SF\d+[A-Z0-9]+)/i,   // Shadowfax tracking format (SF...)
      /AWB\s*[:#-]?\s*([A-Z0-9]+)/i,
      /shipment\s+([A-Z0-9]+)/i,
      /ORDER\s*ID\s*[:#-]?\s*([A-Z0-9_-]+)/i,
      /(?:ID|TRACKING)\s*[:#-]?\s*([A-Z0-9_-]{4,})/i
    ];

    for (const regex of patterns) {
      const match = normalizedInput.match(regex);
      if (match) {
        orderId = match[1];
        // Clean up text if there was a full label captured
        if (orderId.toUpperCase().startsWith('SHIPMENT')) {
          orderId = orderId.replace(/shipment\s+/i, '');
        }
        break;
      }
    }

    // Advanced alphanumeric word scan if no regex matches
    if (!orderId) {
      const words = normalizedInput.split(/[\s,.:;'"?()]+/);
      for (const word of words) {
        // Find uppercase alphanumeric tokens (length 8-20, both letters and numbers)
        if (/^[A-Z0-9]{8,20}$/i.test(word) && /[A-Z]/i.test(word) && /[0-9]/.test(word)) {
          orderId = word;
          break;
        }
      }
    }

    orderId = orderId ? orderId.trim() : '';

    // 3. Resolve Transit Location
    let currentLocation = 'Transit Hub';
    const locationMatch = normalizedInput.match(/(?:at|in|arrived\s+at)\s+the\s+([A-Za-z0-9\s]+?)\s*(?:hub|warehouse|sorting|yard|facility|center|$|\.)/i);
    if (locationMatch) {
      currentLocation = locationMatch[1].trim() + ' Hub';
    } else {
      const hubs = ['Mumbai', 'Delhi', 'Kolkata', 'Chennai', 'Bengaluru', 'Pune', 'Gurugram', 'Surat'];
      for (const hub of hubs) {
        if (text.includes(hub.toUpperCase())) {
          currentLocation = hub + ' Hub';
          break;
        }
      }
    }

    // 4. Resolve ETA
    let eta = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(); // Default 3 days from now
    const etaMatch = normalizedInput.match(/(?:by|delivery\s+on|eta|estimated|before|today)\s+([A-Za-z0-9\s,-]+)(?:\.|,|\s|$)/i);
    if (etaMatch) {
      const matchVal = etaMatch[1].trim().toUpperCase();
      if (matchVal.includes('TODAY')) {
        eta = new Date().toISOString();
      } else {
        const parsedDate = Date.parse(matchVal);
        if (!isNaN(parsedDate)) {
          eta = new Date(parsedDate).toISOString();
        }
      }
    }

    return {
      platform,
      orderId: orderId || 'UNKNOWN',
      eta,
      currentLocation
    };
  }
}
