import { Button, Form, Input, Modal, Table, Tag, message } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../lib/api';

export default function QuotesPage() {
  const qc = useQueryClient();
  const [editId, setEditId] = useState<string | null>(null);
  const [form] = Form.useForm();

  const { data = [], isLoading } = useQuery({ queryKey: ['quotes'], queryFn: api.quotes });

  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) => api.updateProduct(id, data),
    onSuccess: () => {
      message.success('语录包已更新');
      qc.invalidateQueries({ queryKey: ['quotes'] });
      setEditId(null);
      form.resetFields();
    },
    onError: (e: Error) => message.error(e.message),
  });

  return (
    <>
      <p style={{ marginBottom: 16, color: '#64748b' }}>
        语录包为规则对话内容，客户端购买后可下载 JSON 台词库（assetUrl）。
      </p>
      <Table
        rowKey="id"
        loading={isLoading}
        dataSource={data}
        columns={[
          { title: '名称', dataIndex: 'name' },
          { title: '描述', dataIndex: 'description' },
          {
            title: '价格',
            dataIndex: 'priceCents',
            render: (v: number) => `¥${(v / 100).toFixed(2)}`,
          },
          {
            title: '状态',
            dataIndex: 'status',
            render: (s: string) => <Tag color={s === 'published' ? 'green' : 'default'}>{s}</Tag>,
          },
          {
            title: '资源 URL',
            dataIndex: 'assetUrl',
            ellipsis: true,
          },
          {
            title: '操作',
            render: (_, row: Record<string, unknown>) => (
              <Button
                size="small"
                onClick={() => {
                  setEditId(row.id as string);
                  form.setFieldsValue(row);
                }}
              >
                编辑
              </Button>
            ),
          },
        ]}
      />

      <Modal
        title="编辑语录包"
        open={!!editId}
        onCancel={() => setEditId(null)}
        onOk={() => form.submit()}
        confirmLoading={updateMut.isPending}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={(v) => editId && updateMut.mutate({ id: editId, data: v })}
        >
          <Form.Item name="name" label="名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item name="assetUrl" label="语录 JSON URL">
            <Input placeholder="https://..." />
          </Form.Item>
          <Form.Item name="priceCents" label="价格 (分)">
            <Input type="number" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
