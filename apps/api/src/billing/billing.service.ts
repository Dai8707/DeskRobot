import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CatalogService } from '../catalog/catalog.service';
import { EntitlementsService } from '../entitlements/entitlements.service';

@Injectable()
export class BillingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: CatalogService,
    private readonly entitlements: EntitlementsService,
  ) {}

  async createOrder(userId: string, productId: string) {
    const product = await this.catalog.findById(productId);
    if (product.status !== 'published') {
      throw new BadRequestException('商品未上架');
    }

    const expireAt = new Date(Date.now() + 5 * 60 * 1000);
    const order = await this.prisma.order.create({
      data: {
        userId,
        productId,
        amountCents: product.priceCents,
        status: 'pending',
        expireAt,
      },
      include: { product: true },
    });

    // 开发模式：返回模拟二维码 URL
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=deskrobot-order-${order.id}`;

    return { order, qrCodeUrl, expireAt: expireAt.toISOString() };
  }

  async getOrder(userId: string, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
      include: { product: true },
    });
    if (!order) throw new NotFoundException('订单不存在');
    return order;
  }

  /** 开发模式：模拟支付成功 */
  async mockPay(userId: string, orderId: string) {
    const order = await this.getOrder(userId, orderId);
    if (order.status === 'paid') return order;
    if (order.status !== 'pending') {
      throw new BadRequestException(`订单状态不可支付: ${order.status}`);
    }

    const product = order.product;
    if (product.type === 'season_pass') {
      const season = await this.prisma.season.findFirst({
        where: { endAt: { gte: new Date() } },
        orderBy: { startAt: 'desc' },
      });
      if (!season) {
        throw new BadRequestException('当前没有进行中的赛季');
      }
    }

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: { status: 'paid', paidAt: new Date(), channel: 'mock' },
    });

    await this.entitlements.grantProduct(userId, order.productId);

    if (product.type === 'pro_subscription') {
      const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      await this.prisma.user.update({ where: { id: userId }, data: { tier: 'pro' } });
      await this.prisma.subscription.create({
        data: {
          userId,
          productId: order.productId,
          status: 'active',
          currentPeriodStart: new Date(),
          currentPeriodEnd: periodEnd,
        },
      });
    }

    return updated;
  }

  async refundOrder(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { product: true },
    });
    if (!order) throw new NotFoundException('订单不存在');
    if (order.status !== 'paid') {
      throw new BadRequestException(`订单不可退款: ${order.status}`);
    }

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: { status: 'refunded' },
    });

    await this.prisma.userEntitlement.deleteMany({
      where: { userId: order.userId, productId: order.productId },
    });

    if (order.product.type === 'pro_subscription') {
      await this.prisma.user.update({ where: { id: order.userId }, data: { tier: 'free' } });
      await this.prisma.subscription.updateMany({
        where: { userId: order.userId, productId: order.productId, status: 'active' },
        data: { status: 'cancelled' },
      });
    }

    return updated;
  }

  listUserOrders(userId: string) {
    return this.prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { product: true },
    });
  }

  listAllOrders() {
    return this.prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      include: { product: true, user: { select: { id: true, phone: true, nickname: true } } },
    });
  }
}
