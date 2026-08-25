import { DesignDocument } from '../../scene-graph/src/types.js';

export interface MemoryRecord {
  id: string;
  brief: string;
  tags: string[];
  doc: DesignDocument;
  imagePath: string;
  status: 'approved' | 'rejected';
  reason?: string;
  criticScore: number;
  approvedAt?: string;
  rejectedAt?: string;
}

export class BrandMemoryService {
  private static memories: MemoryRecord[] = [];

  public static recordApproval(
    brief: string,
    doc: DesignDocument,
    imagePath: string,
    criticScore = 90
  ): MemoryRecord {
    const tags = this.extractTags(brief);
    const id = `mem_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const record: MemoryRecord = {
      id,
      brief,
      tags,
      doc: JSON.parse(JSON.stringify(doc)),
      imagePath,
      status: 'approved',
      criticScore,
      approvedAt: new Date().toISOString()
    };

    this.memories.push(record);
    return record;
  }

  public static recordRejection(
    brief: string,
    doc: DesignDocument,
    imagePath: string,
    reason = 'User disliked compositional balance'
  ): MemoryRecord {
    const tags = this.extractTags(brief);
    const id = `mem_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const record: MemoryRecord = {
      id,
      brief,
      tags,
      doc: JSON.parse(JSON.stringify(doc)),
      imagePath,
      status: 'rejected',
      reason,
      criticScore: 60,
      rejectedAt: new Date().toISOString()
    };

    this.memories.push(record);
    return record;
  }

  public static listMemories(): MemoryRecord[] {
    return this.memories;
  }

  public static findRelevantPriors(
    brief: string,
    limit = 3
  ): { approvedPriors: MemoryRecord[]; rejectedPatterns: MemoryRecord[] } {
    const targetTags = this.extractTags(brief);

    const scored = this.memories.map(m => {
      const matchCount = m.tags.filter(t => targetTags.includes(t)).length;
      return {
        memory: m,
        score: matchCount
      };
    });

    const approvedPriors = scored
      .filter(s => s.memory.status === 'approved')
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(s => s.memory);

    const rejectedPatterns = scored
      .filter(s => s.memory.status === 'rejected')
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(s => s.memory);

    return { approvedPriors, rejectedPatterns };
  }

  private static extractTags(text: string): string[] {
    const stopWords = new Set(['a', 'an', 'the', 'for', 'and', 'with', 'in', 'on', 'at', 'to', 'of', 'our', 'my', 'ad', 'post', 'instagram']);
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(w => w.length > 2 && !stopWords.has(w));
  }
}
