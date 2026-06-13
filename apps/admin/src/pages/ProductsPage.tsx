import { Button, Form, Input, InputNumber, Modal, Select, Space, Table, Tag, message } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../lib/api';

const typeOptions = [
  { value: 'skin', label: '皮肤' },
  { value: 'pet_egg', label: '宠物蛋' },
  { value: 'action', label: '动作包' },
  { value: 'accessory', label: '配饰' },
  { value: 'season_pass', label: '赛季通行证' },
  { value: 'quote_pack', label: '语录包' },
  { value: 'pro_subscription', label: 'Pro 订阅' },
];

export default function ProductsPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form] = Form.useForm();

  const { data = [], isLoading } = useQuery({ queryKey: ['products'], queryFn: api.products });

  const createMut = useMutation({
    mutationFn: api.createProduct,
    onSuccess: () => {
      message.success('创建成功');
      qc.invalidateQueries({ queryKey: ['products'] });
      setOpen(false);
      form.resetFields();
    },
    onError: (e: Error) => message.error(e.message),
  });

  const publishMut = useMutation({
    mutationFn: ({ id }: { id: string }) => api.updateProduct(id, { status: 'published' }),
    onSuccess: () => {
      message.success('已上架');
      qc.invalidateQueries({ queryKey: ['products'] });
    },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) => api.updateProduct(id, data),
    onSuccess: () => {
      message.success('已保存');
      qc.invalidateQueries({ queryKey: ['products'] });
      setEditId(null);
      form.resetFields();
    },
    onError: (e: Error) => message.error(e.message),
  });

  return (
    <>
      <Space style={{ marginBottom: 16 }}>
        <Button type="primary" onClick={() => setOpen(true)}>
          新建商品
        </Button>
      </Space>
      <Table
        rowKey="id"
        loading={isLoading}
        dataSource={data}
        columns={[
          { title: '名称', dataIndex: 'name' },
          { title: '类型', dataIndex: 'type' },
          {
            title: '价格',
            dataIndex: 'priceCents',
            render: (v: number) => `¥${(v / 100).toFixed(2)}`,
          },
          {
            title: '状态',
            dataIndex: 'status',
            render: (s: string) => (
              <Tag color={s === 'published' ? 'green' : s === 'draft' ? 'default' : 'red'}>{s}</Tag>
            ),
          },
          {
            title: '操作',
            render: (_, row: { id: string; status: string }) => (
              <Space>
                <Button
                  size="small"
                  onClick={() => {
                    setEditId(row.id);
                    form.setFieldsValue(row);
                  }}
                >
                  编辑
                </Button>
                {row.status !== 'published' && (
                  <Button size="small" onClick={() => publishMut.mutate({ id: row.id })}>
                    上架
                  </Button>
                )}
              </Space>
            ),
          },
        ]}
      />

      <Modal title="新建商品" open={open} onCancel={() => setOpen(false)} onOk={() => form.submit()} confirmLoading={createMut.isPending}>
        <Form
          form={form}
          layout="vertical"
          onFinish={(v) => createMut.mutate({ ...v, status: 'draft' })}
          initialValues={{ type: 'skin', priceCents: 600 }}
        >
          <Form.Item name="type" label="类型" rules={[{ required: true }]}>
            <Select options={typeOptions} />
          </Form.Item>
          <Form.Item name="name" label="名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item name="priceCents" label="价格 (分)" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="previewUrl" label="预览图 URL">
            <Input />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="编辑商品"
        open={!!editId}
        onCancel={() => setEditId(null)}
        onOk={() => form.submit()}
        confirmLoading={updateMut.isPending}
      >
        <Form form={form} layout="vertical" onFinish={(v) => editId && updateMut.mutate({ id: editId, data: v })}>
          <Form.Item name="name" label="名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item name="priceCents" label="价格 (分)">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="previewUrl" label="预览图 URL">
            <Input />
          </Form.Item>
          <Form.Item name="assetUrl" label="资源 URL">
            <Input />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select options={[{ value: 'draft' }, { value: 'published' }, { value: 'archived' }]} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
