import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Layout, Menu, Typography, Button, Avatar } from 'antd';
import {
  DashboardOutlined,
  ShoppingOutlined,
  OrderedListOutlined,
  UserOutlined,
  CalendarOutlined,
  CommentOutlined,
  LogoutOutlined,
} from '@ant-design/icons';
import { getToken, clearToken } from '../lib/api';
import './AppLayout.css';

const { Header, Sider, Content } = Layout;

const items = [
  { key: '/', icon: <DashboardOutlined />, label: '概览' },
  { key: '/products', icon: <ShoppingOutlined />, label: '商品管理' },
  { key: '/orders', icon: <OrderedListOutlined />, label: '订单' },
  { key: '/users', icon: <UserOutlined />, label: '用户' },
  { key: '/seasons', icon: <CalendarOutlined />, label: '赛季' },
  { key: '/quotes', icon: <CommentOutlined />, label: '语录包' },
];

export default function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  if (!getToken()) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Layout className="admin-shell" style={{ minHeight: '100vh' }}>
      <Sider width={240} className="admin-sider" breakpoint="lg" collapsedWidth="0">
        <div className="admin-sider-brand">
          <Avatar size={40} src="https://api.dicebear.com/7.x/bottts/svg?seed=deskrobot" />
          <div>
            <Typography.Title level={5} style={{ color: '#fff', margin: 0 }}>
              DeskRobot
            </Typography.Title>
            <Typography.Text style={{ color: 'rgba(255,255,255,0.55)', fontSize: 12 }}>
              Admin Console
            </Typography.Text>
          </div>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname === '/' ? '/' : location.pathname]}
          items={items}
          onClick={({ key }) => navigate(key)}
          className="admin-menu"
        />
      </Sider>
      <Layout>
        <Header className="admin-header">
          <Typography.Text type="secondary">桌面宠物 · 运营后台</Typography.Text>
          <Button
            type="text"
            icon={<LogoutOutlined />}
            onClick={() => {
              clearToken();
              navigate('/login');
            }}
          >
            退出
          </Button>
        </Header>
        <Content className="admin-content">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
