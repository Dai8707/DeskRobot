export type OrderStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'expired';

export type PaymentChannel = 'wechat' | 'alipay';

export interface Order {
  id: string;
  userId: string;
  productId: string;
  amountCents: number;
  currency: string;
  status: OrderStatus;
  channel?: PaymentChannel;
  qrCodeUrl?: string;
  expireAt?: string;
  paidAt?: string;
  createdAt: string;
}

export interface CreateOrderRequest {
  productId: string;
}

export interface CreateOrderResponse {
  order: Order;
  qrCodeUrl: string;
  expireAt: string;
}
