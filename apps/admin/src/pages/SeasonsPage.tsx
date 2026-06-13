import { Button, Form, Input, InputNumber, Modal, Space, Table, Tag, message } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../lib/api';

export default function SeasonsPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();

  const { data = [], isLoading } = useQuery({ queryKey: ['seasons'], queryFn: api.seasons });

  const createMut = useMutation({
    mutationFn: api.createSeason,
    onSuccess: () => {
      message.success('赛季已创建');
      qc.invalidateQueries({ queryKey: ['seasons'] });
      setOpen(false);
      form.resetFields();
    },
    onError: (e: Error) => message.error(e.message),
  });

  return (
    <>
      <Space style={{ marginBottom: 16 }}>
        <Button type="primary" onClick={() => setOpen(true)}>
          新建赛季
        </Button>
      </Space>
      <Table
        rowKey="id"
        loading={isLoading}
        dataSource={data}
        columns={[
          { title: '名称', dataIndex: 'name' },
          { title: '开始', dataIndex: 'startAt', render: (v: string) => new Date(v).toLocaleDateString() },
          { title: '结束', dataIndex: 'endAt', render: (v: string) => new Date(v).toLocaleDateString() },
          {
            title: '价格',
            dataIndex: 'priceCents',
            render: (v: number) => `¥${(v / 100).toFixed(2)}`,
          },
          {
            title: '状态',
            render: (_, row: { startAt: string; endAt: string }) => {
              const now = Date.now();
              const active = now >= new Date(row.startAt).getTime() && now <= new Date(row.endAt).getTime();
              return <Tag color={active ? 'green' : 'default'}>{active ? '进行中' : '未开始/已结束'}</Tag>;
            },
          },
        ]}
      />

      <Modal title="新建赛季" open={open} onCancel={() => setOpen(false)} onOk={() => form.submit()} confirmLoading={createMut.isPending}>
        <Form
          form={form}
          layout="vertical"
          onFinish={(v) =>
            createMut.mutate({
              name: v.name,
              priceCents: v.priceCents,
              startAt: new Date(v.startAt).toISOString(),
              endAt: new Date(v.endAt).toISOString(),
            })
          }
          initialValues={{ priceCents: 2500 }}
        >
          <Form.Item name="name" label="赛季名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="startAt" label="开始日期" rules={[{ required: true }]}>
            <Input type="date" />
          </Form.Item>
          <Form.Item name="endAt" label="结束日期" rules={[{ required: true }]}>
            <Input type="date" />
          </Form.Item>
          <Form.Item name="priceCents" label="季票价格 (分)" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
