import { Injectable } from '@nestjs/common';

@Injectable()
export class RepetitionDetector {
  private pipelineInstance: any = null;
  private isLoaded = false;
  private loadAttempted = false;

  constructor() {
    this.initPipeline();
  }

  private async initPipeline() {
    if (this.loadAttempted) return;
    this.loadAttempted = true;
    try {
      console.log('RepetitionDetector: Initializing Xenova/all-MiniLM-L6-v2 pipeline...');
      const { pipeline } = await Function('return import("@xenova/transformers")')();
      this.pipelineInstance = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
      this.isLoaded = true;
      console.log('RepetitionDetector: Xenova pipeline loaded successfully.');
    } catch (error) {
      console.warn('RepetitionDetector: Failed to load Xenova pipeline (running in high-fidelity string similarity fallback mode):', error.message);
    }
  }

  async evaluateSimilarity(incomingText: string, interactionTexts: string[], interactionEmbeddings: number[][]): Promise<{ loopDetected: boolean; maxSimilarity: number }> {
    // Dynamically try to load again if it failed or hasn't loaded
    if (!this.isLoaded && !this.loadAttempted) {
      await this.initPipeline();
    }

    if (this.isLoaded && this.pipelineInstance) {
      try {
        const result = await this.pipelineInstance(incomingText, { pooling: 'mean', normalize: true });
        const extractionVector = Array.from(result.data) as number[];

        let maxDistance = 0;
        for (const historicVector of interactionEmbeddings) {
          if (!historicVector || historicVector.length === 0) continue;
          // Calculate dot product on pre-normalized inputs
          const distance = extractionVector.reduce((sum, coordinate, idx) => sum + coordinate * historicVector[idx], 0);
          if (distance > maxDistance) {
            maxDistance = distance;
          }
        }

        // Return vector, maxDistance, and loopDetected flag (threshold 0.82)
        return {
          loopDetected: maxDistance > 0.82,
          maxSimilarity: maxDistance
        };
      } catch (err) {
        console.error('Xenova execution failed, falling back to Jaccard similarity:', err);
        return this.evaluateLocalSimilarity(incomingText, interactionTexts);
      }
    } else {
      return this.evaluateLocalSimilarity(incomingText, interactionTexts);
    }
  }

  // Fallback function to generate mock embedding vectors when Xenova is not active
  async generateVector(text: string): Promise<number[]> {
    if (this.isLoaded && this.pipelineInstance) {
      try {
        const result = await this.pipelineInstance(text, { pooling: 'mean', normalize: true });
        return Array.from(result.data) as number[];
      } catch {
        return this.mockVector(text);
      }
    }
    return this.mockVector(text);
  }

  private mockVector(text: string): number[] {
    // Simple deterministic vector for fallback
    const vector = new Array(384).fill(0);
    const clean = text.toLowerCase().replace(/[^a-z]/g, '');
    for (let i = 0; i < clean.length; i++) {
      const charCode = clean.charCodeAt(i);
      const index = (charCode * (i + 1)) % 384;
      vector[index] += 1;
    }
    // Normalize vector
    const magnitude = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0)) || 1;
    return vector.map(v => v / magnitude);
  }

  private evaluateLocalSimilarity(incomingText: string, interactionTexts: string[]): { loopDetected: boolean; maxSimilarity: number } {
    let maxSim = 0;
    const incomingTokens = this.tokenize(incomingText);

    for (const historicText of interactionTexts) {
      const historicTokens = this.tokenize(historicText);
      const sim = this.calculateJaccardSimilarity(incomingTokens, historicTokens);
      if (sim > maxSim) {
        maxSim = sim;
      }
    }

    // Jaccard similarity threshold for loop detection is typically lower than vector cosine similarity
    // A 70% Jaccard word overlap is a very strong match for repetition.
    return {
      loopDetected: maxSim > 0.65,
      maxSimilarity: maxSim
    };
  }

  private tokenize(text: string): Set<string> {
    const words = text.toLowerCase()
      .replace(/[.,/#!$%^&*;:{}=\-_`~()?]/g, '')
      .split(/\s+/)
      .filter(w => w.length > 2); // Exclude short pronouns
    return new Set(words);
  }

  private calculateJaccardSimilarity(setA: Set<string>, setB: Set<string>): number {
    if (setA.size === 0 || setB.size === 0) return 0;
    const intersection = new Set([...setA].filter(x => setB.has(x)));
    const union = new Set([...setA, ...setB]);
    return intersection.size / union.size;
  }
}
