export type UserRole = 'admin' | 'designer' | 'marketer' | 'viewer';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  userId: string;
  role: UserRole;
  action: string;
  details: any;
  allowed: boolean;
}

export interface BrandGuardrailConfig {
  lockPrimaryColors: boolean;
  lockFontFamilies: boolean;
  lockLogoLockup: boolean;
  enforceMinimumContrastRatio: number;
}

export class EnterpriseGovernanceService {
  private static auditLogs: AuditLogEntry[] = [];
  private static guardrailConfig: BrandGuardrailConfig = {
    lockPrimaryColors: true,
    lockFontFamilies: true,
    lockLogoLockup: true,
    enforceMinimumContrastRatio: 4.5
  };

  public static getGuardrails(): BrandGuardrailConfig {
    return this.guardrailConfig;
  }

  public static setGuardrails(config: Partial<BrandGuardrailConfig>): BrandGuardrailConfig {
    this.guardrailConfig = { ...this.guardrailConfig, ...config };
    return this.guardrailConfig;
  }

  public static validateMutationPermission(
    role: UserRole,
    mutationType: 'content' | 'fontSize' | 'color' | 'fill' | 'layout' | 'brandToken',
    nodeName?: string
  ): { allowed: boolean; reason?: string } {
    // 1. Viewer can never modify
    if (role === 'viewer') {
      return { allowed: false, reason: 'Viewers have read-only access to campaign documents.' };
    }

    // 2. Admin & Designer have full permissions
    if (role === 'admin' || role === 'designer') {
      return { allowed: true };
    }

    // 3. Marketer has copy and layout permissions, but guarded against breaking brand tokens
    if (role === 'marketer') {
      const isBrandLockedNode = nodeName && (
        nodeName.toLowerCase().includes('logo') ||
        nodeName.toLowerCase().includes('tagline') ||
        nodeName.toLowerCase().includes('brand')
      );

      if (isBrandLockedNode && this.guardrailConfig.lockLogoLockup) {
        return {
          allowed: false,
          reason: 'Brand Guardrail: Marketer role cannot modify protected brand logo lockups.'
        };
      }

      if ((mutationType === 'color' || mutationType === 'fill' || mutationType === 'brandToken') && this.guardrailConfig.lockPrimaryColors) {
        return {
          allowed: false,
          reason: 'Brand Guardrail: Core brand color tokens are locked by Enterprise Admin.'
        };
      }

      return { allowed: true };
    }

    return { allowed: true };
  }

  public static logAction(
    userId: string,
    role: UserRole,
    action: string,
    details: any,
    allowed: boolean
  ): AuditLogEntry {
    const entry: AuditLogEntry = {
      id: `audit_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
      userId,
      role,
      action,
      details,
      allowed
    };
    this.auditLogs.unshift(entry);
    if (this.auditLogs.length > 200) this.auditLogs.pop();
    return entry;
  }

  public static getAuditLogs(): AuditLogEntry[] {
    return this.auditLogs;
  }
}
