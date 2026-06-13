import { Table, Tag } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

export default function UsersPage() {
  const { data = [], isLoading } = useQuery({ queryKey: ['users'], queryFn: api.users });

  return (
    <Table
      rowKey="id"
      loading={isLoading}
      dataSource={data}
      columns={[
        { title: '昵称', dataIndex: 'nickname' },
        { title: '手机', dataIndex: 'phone' },
        {
          title: '等级',
          dataIndex: 'tier',
          render: (t: string) => <Tag color={t === 'pro' ? 'gold' : 'default'}>{t}</Tag>,
        },
        { title: '注册时间', dataIndex: 'createdAt' },
      ]}
    />
  );
}
