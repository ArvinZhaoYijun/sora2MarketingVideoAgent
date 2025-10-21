import prisma from '../db';
import { addDays, isAfter } from 'date-fns';

export interface VIPLimits {
  canGenerate: boolean;
  remainingVideos: number;
  isVIP: boolean;
  vipTier?: string;
  reason?: string;
}

export class VIPManager {
  /**
   * Check if user can generate videos
   */
  async checkUserLimits(userId: string): Promise<VIPLimits> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return {
        canGenerate: false,
        remainingVideos: 0,
        isVIP: false,
        reason: 'User not found',
      };
    }

    // Check if VIP is active
    const isVIPActive = user.isVIP && user.vipExpiredAt && isAfter(user.vipExpiredAt, new Date());

    // Reset monthly counter if needed
    const needsReset = isAfter(new Date(), addDays(user.lastResetAt, 30));
    if (needsReset) {
      await prisma.user.update({
        where: { id: userId },
        data: {
          monthlyUsage: 0,
          lastResetAt: new Date(),
        },
      });
      user.monthlyUsage = 0;
    }

    // Get limits based on VIP tier
    const limits = this.getLimitsByTier(user.vipTier || 'FREE');

    // Check credits
    if (user.credits > 0) {
      return {
        canGenerate: true,
        remainingVideos: user.credits,
        isVIP: isVIPActive,
        vipTier: user.vipTier || 'FREE',
      };
    }

    // Check monthly limit
    if (user.monthlyUsage >= limits.monthlyLimit) {
      return {
        canGenerate: false,
        remainingVideos: 0,
        isVIP: isVIPActive,
        vipTier: user.vipTier || 'FREE',
        reason: 'Monthly limit reached',
      };
    }

    return {
      canGenerate: true,
      remainingVideos: limits.monthlyLimit - user.monthlyUsage,
      isVIP: isVIPActive,
      vipTier: user.vipTier || 'FREE',
    };
  }

  /**
   * Consume user credit/usage
   */
  async consumeUsage(userId: string): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Prefer using credits first
    if (user.credits > 0) {
      await prisma.user.update({
        where: { id: userId },
        data: {
          credits: { decrement: 1 },
          usageCount: { increment: 1 },
        },
      });
    } else {
      await prisma.user.update({
        where: { id: userId },
        data: {
          monthlyUsage: { increment: 1 },
          usageCount: { increment: 1 },
        },
      });
    }
  }

  /**
   * Add credits to user
   */
  async addCredits(userId: string, amount: number): Promise<void> {
    await prisma.user.update({
      where: { id: userId },
      data: {
        credits: { increment: amount },
      },
    });
  }

  /**
   * Activate VIP membership
   */
  async activateVIP(userId: string, tier: string, durationDays: number): Promise<void> {
    const expiredAt = addDays(new Date(), durationDays);

    await prisma.user.update({
      where: { id: userId },
      data: {
        isVIP: true,
        vipTier: tier,
        vipExpiredAt: expiredAt,
      },
    });
  }

  /**
   * Get limits by VIP tier
   */
  private getLimitsByTier(tier: string): { monthlyLimit: number; maxScripts: number } {
    const limits: Record<string, { monthlyLimit: number; maxScripts: number }> = {
      FREE: {
        monthlyLimit: parseInt(process.env.FREE_USER_DAILY_LIMIT || '2') * 30,
        maxScripts: 3,
      },
      BASIC: {
        monthlyLimit: 50,
        maxScripts: 5,
      },
      PRO: {
        monthlyLimit: parseInt(process.env.VIP_MONTHLY_LIMIT || '100'),
        maxScripts: 10,
      },
      ENTERPRISE: {
        monthlyLimit: 500,
        maxScripts: 20,
      },
    };

    return limits[tier] || limits.FREE;
  }

  /**
   * Get max scripts per product based on VIP tier
   */
  getMaxScripts(tier: string): number {
    return this.getLimitsByTier(tier).maxScripts;
  }
}

export const vipManager = new VIPManager();
