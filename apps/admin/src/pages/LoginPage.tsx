import { Button, Card, Form, Input, Typography } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, setToken } from '../lib/api';
import './LoginPage.css';

export default function LoginPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onFinish = async (values: { username: string; password: string }) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.login(values.username, values.password);
      setToken(res.accessToken);
      navigate('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : '登录失败');
      throw e;
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login">
      <div className="admin-login-bg" aria-hidden />
      <Card className="admin-login-card" bordered={false}>
        <div className="admin-login-brand">
          <img src="https://api.dicebear.com/7.x/bottts/svg?seed=deskrobot" alt="" />
          <div>
            <Typography.Title level={3} style={{ margin: 0 }}>
              DeskRobot
            </Typography.Title>
            <Typography.Text type="secondary">运营管理中心</Typography.Text>
          </div>
        </div>
        {error && <div className="admin-login-error">{error}</div>}
        <Form layout="vertical" onFinish={onFinish} initialValues={{ username: 'admin', password: 'admin123' }}>
          <Form.Item name="username" label="用户名" rules={[{ required: true }]}>
            <Input size="large" />
          </Form.Item>
          <Form.Item name="password" label="密码" rules={[{ required: true }]}>
            <Input.Password size="large" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block size="large" loading={loading}>
            登录
          </Button>
        </Form>
      </Card>
    </div>
  );
}
