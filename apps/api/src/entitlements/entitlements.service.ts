import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class EntitlementsService {
  constructor(private readonly prisma: PrismaService) {}

  async grantProduct(userId: string, productId: string) {
    return this.prisma.userEntitlement.upsert({
      where: { userId_productId: { userId, productId } },
      create: { userId, productId },
      update: {},
    });
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    const entitlements = await this.prisma.userEntitlement.findMany({ where: { userId } });
    const sub = await this.prisma.subscription.findFirst({
      where: { userId, status: 'active' },
      orderBy: { createdAt: 'desc' },
    });

    const tier = user?.tier ?? 'free';
    const isPro = tier === 'pro' || (sub?.currentPeriodEnd && sub.currentPeriodEnd > new Date());

    return {
      tier: isPro ? 'pro' : 'free',
      ownedProductIds: entitlements.map((e) => e.productId),
      subscriptionExpiresAt: sub?.currentPeriodEnd?.toISOString(),
      petSlots: isPro ? 2 : 1,
      accessorySlots: isPro ? 5 : 1,
    };
  }
}
