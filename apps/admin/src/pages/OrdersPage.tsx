import { Button, Table, Tag, message } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

export default function OrdersPage() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ['orders'], queryFn: api.orders });

  const refundMut = useMutation({
    mutationFn: api.refundOrder,
    onSuccess: () => {
      message.success('退款成功');
      qc.invalidateQueries({ queryKey: ['orders'] });
    },
    onError: (e: Error) => message.error(e.message),
  });

  return (
    <Table
      rowKey="id"
      loading={isLoading}
      dataSource={data}
      columns={[
        { title: '订单 ID', dataIndex: 'id', ellipsis: true },
        {
          title: '用户',
          render: (_, r: { user?: { nickname?: string; phone?: string } }) =>
            r.user?.nickname ?? r.user?.phone ?? '-',
        },
        {
          title: '商品',
          render: (_, r: { product?: { name?: string } }) => r.product?.name ?? '-',
        },
        {
          title: '金额',
          dataIndex: 'amountCents',
          render: (v: number) => `¥${(v / 100).toFixed(2)}`,
        },
        {
          title: '状态',
          dataIndex: 'status',
          render: (s: string) => (
            <Tag color={s === 'paid' ? 'green' : s === 'refunded' ? 'red' : 'orange'}>{s}</Tag>
          ),
        },
        { title: '创建时间', dataIndex: 'createdAt' },
        {
          title: '操作',
          render: (_, row: { id: string; status: string }) =>
            row.status === 'paid' ? (
              <Button size="small" danger loading={refundMut.isPending} onClick={() => refundMut.mutate(row.id)}>
                退款
              </Button>
            ) : null,
        },
      ]}
    />
  );
}
