import { Card, Col, Row, Statistic } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

export default function DashboardPage() {
  const { data, isLoading } = useQuery({ queryKey: ['stats'], queryFn: api.stats });

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} sm={12} lg={6}>
        <Card loading={isLoading}>
          <Statistic title="用户数" value={data?.users ?? 0} />
        </Card>
      </Col>
      <Col xs={24} sm={12} lg={6}>
        <Card loading={isLoading}>
          <Statistic title="商品数" value={data?.products ?? 0} />
        </Card>
      </Col>
      <Col xs={24} sm={12} lg={6}>
        <Card loading={isLoading}>
          <Statistic title="已支付订单" value={data?.paidOrders ?? 0} />
        </Card>
      </Col>
      <Col xs={24} sm={12} lg={6}>
        <Card loading={isLoading}>
          <Statistic title="总收入 (元)" value={(data?.revenueCents ?? 0) / 100} precision={2} />
        </Card>
      </Col>
    </Row>
  );
}
