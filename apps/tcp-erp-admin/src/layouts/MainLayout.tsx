import {
  BellOutlined,
  DashboardOutlined,
  DatabaseOutlined,
  DollarOutlined,
  FileSearchOutlined,
  FormOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SearchOutlined,
  SettingOutlined,
  ToolOutlined,
  UserOutlined
} from '@ant-design/icons';
import { Avatar, Badge, Button, Dropdown, Empty, Input, Layout, List, Menu, Space, Tooltip, Typography, message } from 'antd';
import type { MenuProps } from 'antd';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import type { PlatformNotification, PlatformUser } from '@tcp/api-client';
import { clearSession, loadSession, platformClient, saveUserToSession } from '../services/platformClient';
import { canAccessMenu } from '../auth/permissions';

const { Header, Sider, Content } = Layout;
const SIDER_COLLAPSED_STORAGE_KEY = 'tcp-erp.sider-collapsed';

const menuItems: MenuProps['items'] = [
  { key: '/dashboard', icon: <DashboardOutlined />, label: 'ダッシュボード' },
  {
    key: 'estimates',
    icon: <FileSearchOutlined />,
    label: '案件管理',
    children: [
      { key: '/estimates', label: '案件一覧' },
      { key: '/estimates/new', label: '新規案件' }
    ]
  },
  {
    key: 'proofs',
    icon: <FormOutlined />,
    label: '校正管理',
    children: [
      { key: '/proofs', label: '校正依頼一覧' }
    ]
  },
  {
    key: 'production-purchase',
    icon: <ToolOutlined />,
    label: '生産・仕入管理',
    children: [
      { key: '/production/instructions', label: '生産指示・仕入一覧' }
    ]
  },
  {
    key: 'finance',
    icon: <DollarOutlined />,
    label: '売上・入金管理',
    children: [
      { key: '/finance/sales-postings', label: '売上計上・入金確認' }
    ]
  },
  {
    key: 'masters',
    icon: <DatabaseOutlined />,
    label: 'マスタ管理',
    children: [
      { key: '/masters/customers', label: '顧客マスタ' },
      { key: '/masters/products', label: '商品マスタ' },
      { key: '/masters/spec-templates', label: '仕様テンプレート' },
      { key: '/masters/label-templates', label: 'ラベルテンプレート' },
      { key: '/masters/product-types', label: '商品区分マスタ' },
      { key: '/masters/proof-request-templates', label: '校正依頼書テンプレート' },
      {
        key: 'masters-cost',
        label: '原価計算マスタ',
        children: [
          { key: '/masters/parts-materials', label: '部材・材料マスタ' },
          { key: '/masters/cost-grid-templates', label: '原価計算テンプレート' }
        ]
      },
      { key: '/masters/factories', label: '工場・仕入先マスタ' },
      { key: '/masters/dropdown-options', label: '選択肢マスタ' }
    ]
  },
  {
    key: 'settings',
    icon: <SettingOutlined />,
    label: 'システム設定',
    children: [{ key: '/settings/users', label: 'ユーザー・権限管理' }]
  }
];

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

function textOfLabel(label: unknown) {
  if (typeof label === 'string') return label;
  if (typeof label === 'number') return String(label);
  return '';
}

function searchMenuItems(items: NonNullable<MenuProps['items']>, keyword: string): MenuProps['items'] {
  const query = keyword.trim().toLowerCase();
  if (!query) return items;
  return items
    .map((item) => {
      if (!item || !('key' in item)) return item;
      const children = 'children' in item && item.children ? searchMenuItems(item.children, keyword) : undefined;
      const label = 'label' in item ? textOfLabel(item.label) : '';
      const matched = label.toLowerCase().includes(query) || String(item.key).toLowerCase().includes(query);
      if (children?.length || matched) {
        return { ...item, children };
      }
      return null;
    })
    .filter(Boolean) as MenuProps['items'];
}

function selectedKey(pathname: string, search = '') {
  if (pathname === '/') {
    return '/dashboard';
  }
  if (pathname.startsWith('/proofs/')) {
    return '/proofs';
  }
  if (pathname.startsWith('/production/')) {
    return '/production/instructions';
  }
  if (pathname.startsWith('/finance/')) {
    return '/finance/sales-postings';
  }
  if (pathname.startsWith('/masters/cost-grid-templates/')) {
    return '/masters/cost-grid-templates';
  }
  if (pathname.startsWith('/masters/spec-templates')) {
    return '/masters/spec-templates';
  }
  if (pathname.startsWith('/masters/customers/')) {
    return '/masters/customers';
  }
  return pathname;
}

export function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [currentUser, setCurrentUser] = useState<PlatformUser | undefined>(() => loadSession()?.user);
  const [notifications, setNotifications] = useState<PlatformNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [siderCollapsed, setSiderCollapsed] = useState(
    () => window.localStorage.getItem(SIDER_COLLAPSED_STORAGE_KEY) === 'true'
  );
  const [menuSearch, setMenuSearch] = useState('');
  const visibleMenuItems = useMemo(
    () => searchMenuItems(filterMenuItems(menuItems ?? [], currentUser) ?? [], siderCollapsed ? '' : menuSearch),
    [currentUser, menuSearch, siderCollapsed]
  );

  useEffect(() => {
    const session = loadSession();
    if (!session) {
      const next = `${location.pathname}${location.search}`;
      navigate(`/login?next=${encodeURIComponent(next)}`, { replace: true });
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
          const next = `${location.pathname}${location.search}`;
          navigate(`/login?next=${encodeURIComponent(next)}`, { replace: true });
          return;
        }
        setCurrentUser(session.user);
      });
  }, [location.pathname, location.search, navigate]);

  useEffect(() => {
    window.localStorage.setItem(SIDER_COLLAPSED_STORAGE_KEY, String(siderCollapsed));
  }, [siderCollapsed]);

  const toggleSiderCollapsed = () => setSiderCollapsed((current) => !current);

  async function loadNotifications() {
    try {
      const [items, count] = await Promise.all([
        platformClient.listNotifications(false),
        platformClient.getUnreadNotificationCount()
      ]);
      setNotifications(items);
      setUnreadCount(count.unreadCount);
    } catch {
      setNotifications([]);
      setUnreadCount(0);
    }
  }

  useEffect(() => {
    if (currentUser) {
      void loadNotifications();
    }
  }, [currentUser?.userId]);

  async function openNotification(item: PlatformNotification) {
    try {
      if (!item.readAt) {
        await platformClient.markNotificationRead(item.notificationId);
      }
      await loadNotifications();
      navigate(item.jumpPath);
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '通知を開けませんでした');
    }
  }

  const notificationPanel = (
    <div className="notification-panel">
      <div className="notification-panel-head">
        <strong>通知</strong>
        <Button
          size="small"
          type="link"
          disabled={!unreadCount}
          onClick={async () => {
            await platformClient.markAllNotificationsRead();
            await loadNotifications();
          }}
        >
          すべて既読
        </Button>
      </div>
      {notifications.length ? (
        <List
          size="small"
          dataSource={notifications}
          renderItem={(item) => (
            <List.Item className={item.readAt ? 'notification-item' : 'notification-item notification-item-unread'} onClick={() => void openNotification(item)}>
              <List.Item.Meta title={item.title} description={item.body ?? item.createdAt} />
            </List.Item>
          )}
        />
      ) : (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="通知はありません" />
      )}
    </div>
  );

  return (
    <Layout className="app-layout">
      <Sider width={240} collapsedWidth={72} collapsed={siderCollapsed} trigger={null} className={`app-sider${siderCollapsed ? ' app-sider-collapsed' : ''}`}>
        <div className="brand">
          <img src="/brand/tcp-customer-mark.png" alt="TOTAL CREATIVE PLANNING" className="brand-logo-mark" />
          {!siderCollapsed ? (
            <div className="brand-copy">
              <Typography.Title level={4}>SL-Flow</Typography.Title>
              <Typography.Text type="secondary">販売管理システム</Typography.Text>
            </div>
          ) : null}
          <Tooltip title={siderCollapsed ? 'メニューを展開' : 'メニューを折りたたむ'} placement="right">
            <Button
              aria-label={siderCollapsed ? 'メニューを展開' : 'メニューを折りたたむ'}
              className="sider-collapse-button"
              icon={siderCollapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              type="text"
              onClick={toggleSiderCollapsed}
            />
          </Tooltip>
        </div>
        {!siderCollapsed ? (
          <div className="menu-search">
            <Input
              size="small"
              allowClear
              prefix={<SearchOutlined />}
              placeholder="メニュー検索"
              value={menuSearch}
              onChange={(event) => setMenuSearch(event.target.value)}
            />
          </div>
        ) : null}
        <Menu
          mode="inline"
          inlineCollapsed={siderCollapsed}
          items={visibleMenuItems}
          selectedKeys={[selectedKey(location.pathname, location.search)]}
          defaultOpenKeys={['estimates', 'proofs', 'production-purchase', 'finance', 'masters']}
          onClick={({ key }) => {
            const targetPath = String(key);
            if (targetPath.startsWith('/')) {
              navigate(targetPath);
            }
          }}
        />
      </Sider>
      <Layout>
        <Header className="app-header">
          <Space size={16}>
            <Dropdown trigger={['click']} popupRender={() => notificationPanel} placement="bottomRight">
              <Badge count={unreadCount} size="small">
                <Button type="text" aria-label="通知" icon={<BellOutlined className="header-icon" />} />
              </Badge>
            </Dropdown>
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
