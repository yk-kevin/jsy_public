import {
  BellOutlined,
  DashboardOutlined,
  DatabaseOutlined,
  FileSearchOutlined,
  FormOutlined,
  SearchOutlined,
  SettingOutlined,
  UserOutlined
} from '@ant-design/icons';
import { Avatar, Badge, Button, DatePicker, Input, Layout, Menu, Space, Typography } from 'antd';
import type { MenuProps } from 'antd';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import type { PlatformUser } from '@tcp/api-client';
import { clearSession, loadSession, platformClient, saveUserToSession } from '../services/platformClient';
import { canAccessMenu } from '../auth/permissions';

const { Header, Sider, Content } = Layout;
const { RangePicker } = DatePicker;

const menuItems: MenuProps['items'] = [
  { key: '/dashboard', icon: <DashboardOutlined />, label: 'ダッシュボード' },
  {
    key: 'estimates',
    icon: <FileSearchOutlined />,
    label: '見積案件',
    children: [
      { key: '/estimates', label: '見積案件一覧' },
      { key: '/estimates/new', label: '案件作成' }
    ]
  },
  {
    key: 'proofs',
    icon: <FormOutlined />,
    label: '校正依頼',
    children: [{ key: '/proofs', label: '校正依頼一覧' }]
  },
  {
    key: 'masters',
    icon: <DatabaseOutlined />,
    label: 'マスタ管理',
    children: [
      { key: '/masters/customers', label: '顧客マスタ' },
      { key: '/masters/product-types', label: '商品タイプ' },
      { key: '/masters/factories', label: '工場・仕入先マスタ' }
    ]
  },
  {
    key: 'settings',
    icon: <SettingOutlined />,
    label: '設定',
    children: [{ key: '/settings/users', label: 'ユーザー・権限設定' }]
  }
];

const mastersMenu = menuItems.find((item) => item && 'key' in item && item.key === 'masters') as
  | (NonNullable<MenuProps['items']>[number] & { children?: NonNullable<MenuProps['items']> })
  | undefined;
mastersMenu?.children?.push({ key: '/masters/cost-grid-templates', label: '原価計算テンプレート' });

function filterMenuItems(items: NonNullable<MenuProps['items']>, user?: PlatformUser): MenuProps['items'] {
  return items
    .map((item) => {
      if (!item || !('key' in item)) {
        return item;
      }
      const children = 'children' in item && item.children ? filterMenuItems(item.children, user) : undefined;
      const key = String(item.key);
      if (children?.length) {
        return { ...item, children };
      }
      return canAccessMenu(key, user) ? item : null;
    })
    .filter(Boolean) as MenuProps['items'];
}

function selectedKey(pathname: string) {
  if (pathname === '/') {
    return '/dashboard';
  }
  return pathname;
}

export function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [currentUser, setCurrentUser] = useState<PlatformUser | undefined>(() => loadSession()?.user);

  useEffect(() => {
    const session = loadSession();
    if (!session) {
      navigate('/login', { replace: true });
      return;
    }
    void platformClient
      .getCurrentPlatformUser()
      .then((user) => {
        setCurrentUser(user);
        saveUserToSession(user);
      })
      .catch(() => {
        if (!loadSession()) {
          navigate('/login', { replace: true });
          return;
        }
        setCurrentUser(session.user);
      });
  }, [navigate]);

  return (
    <Layout className="app-layout">
      <Sider width={240} className="app-sider">
        <div className="brand">
          <img src="/brand/tcp-customer-mark.png" alt="TOTAL CREATIVE PLANNING" className="brand-logo-mark" />
          <div>
            <Typography.Title level={4}>TCP SalesOne</Typography.Title>
            <Typography.Text type="secondary">TCP販売管理システム</Typography.Text>
          </div>
        </div>
        <Menu
          mode="inline"
          items={filterMenuItems(menuItems ?? [], currentUser)}
          selectedKeys={[selectedKey(location.pathname)]}
          defaultOpenKeys={['estimates', 'proofs', 'final', 'sales', 'masters', 'settings']}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>
      <Layout>
        <Header className="app-header">
          <Input
            className="global-search"
            prefix={<SearchOutlined />}
            placeholder="案件番号・顧客名・商品名で検索"
            allowClear
          />
          <Space size={16}>
            <RangePicker />
            <Badge count={3} size="small">
              <BellOutlined className="header-icon" />
            </Badge>
            <Space size={10}>
              <Avatar icon={<UserOutlined />} />
              <div className="user-meta">
                <strong>{currentUser?.displayName ?? 'ログイン中'}</strong>
                <span>
                  {currentUser?.department ?? 'ADMIN'} / {currentUser?.roleName ?? '管理者'}
                </span>
              </div>
            </Space>
            <Button
              size="small"
              onClick={() => {
                clearSession();
                navigate('/login', { replace: true });
              }}
            >
              ログアウト
            </Button>
          </Space>
        </Header>
        <Content className="app-content">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
