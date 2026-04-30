import {
  BellOutlined,
  DashboardOutlined,
  DatabaseOutlined,
  FileSearchOutlined,
  FormOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SearchOutlined,
  SettingOutlined,
  ShoppingCartOutlined,
  UserOutlined
} from '@ant-design/icons';
import { Avatar, Badge, Button, DatePicker, Input, Layout, Menu, Space, Tooltip, Typography } from 'antd';
import type { MenuProps } from 'antd';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import type { PlatformUser } from '@tcp/api-client';
import { clearSession, loadSession, platformClient, saveUserToSession } from '../services/platformClient';
import { canAccessMenu } from '../auth/permissions';

const { Header, Sider, Content } = Layout;
const { RangePicker } = DatePicker;
const SIDER_COLLAPSED_STORAGE_KEY = 'tcp-erp.sider-collapsed';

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
    key: 'final-estimates',
    icon: <MenuUnfoldOutlined />,
    label: '最終見積',
    children: [
      { key: '/final-estimates', label: '最終見積・受注' },
      { key: '/production/instructions', label: '下版・生産連絡' },
      { key: '/purchases/receivings', label: '仕入れ・入荷' }
    ]
  },
  {
    key: 'sales',
    icon: <ShoppingCartOutlined />,
    label: '受注・売上',
    children: [
      { key: '/sales/customer-orders', label: '顧客発注書受領' },
      { key: '/sales/imports', label: '売上データ取込' }
    ]
  },
  {
    key: 'masters',
    icon: <DatabaseOutlined />,
    label: 'マスタ管理',
    children: [
      { key: '/masters/customers', label: '顧客マスタ' },
      { key: '/masters/product-types', label: '商品タイプ' },
      {
        key: 'masters-cost',
        label: '原価マスタ',
        children: [
          { key: '/masters/parts-materials', label: '部材・材料' },
          { key: '/masters/supplier-prices', label: '供应商単価' },
          { key: '/masters/cost-grid-templates', label: '原価計算テンプレート' }
        ]
      },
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

function selectedKey(pathname: string) {
  if (pathname === '/') {
    return '/dashboard';
  }
  if (pathname.startsWith('/masters/cost-grid-templates/')) {
    return '/masters/cost-grid-templates';
  }
  return pathname;
}

export function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [currentUser, setCurrentUser] = useState<PlatformUser | undefined>(() => loadSession()?.user);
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

  useEffect(() => {
    window.localStorage.setItem(SIDER_COLLAPSED_STORAGE_KEY, String(siderCollapsed));
  }, [siderCollapsed]);

  const toggleSiderCollapsed = () => setSiderCollapsed((current) => !current);

  return (
    <Layout className="app-layout">
      <Sider width={240} collapsedWidth={72} collapsed={siderCollapsed} trigger={null} className={`app-sider${siderCollapsed ? ' app-sider-collapsed' : ''}`}>
        <div className="brand">
          <img src="/brand/tcp-customer-mark.png" alt="TOTAL CREATIVE PLANNING" className="brand-logo-mark" />
          {!siderCollapsed ? (
            <div className="brand-copy">
              <Typography.Title level={4}>SalesOne</Typography.Title>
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
          selectedKeys={[selectedKey(location.pathname)]}
          defaultOpenKeys={['estimates', 'proofs', 'final-estimates', 'sales', 'masters', 'masters-cost', 'settings']}
          onClick={({ key }) => {
            if (String(key).startsWith('/')) {
              navigate(key);
            }
          }}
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
