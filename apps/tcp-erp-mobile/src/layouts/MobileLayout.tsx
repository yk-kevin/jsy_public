import {
  AppstoreOutlined,
  BellOutlined,
  DashboardOutlined,
  DatabaseOutlined,
  FileSearchOutlined,
  FormOutlined,
  MenuOutlined,
  SearchOutlined,
  SettingOutlined,
  UserOutlined
} from '@ant-design/icons';
import { Avatar, Badge, Button, Drawer, Input, Typography, message } from 'antd';
import type { ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import type { PlatformUser } from '@tcp/api-client';
import { canAccessMenu } from '../auth/permissions';
import { clearSession, loadSession, platformClient, saveUserToSession } from '../services/platformClient';

type MenuLink = {
  path: string;
  label: string;
  icon: ReactNode;
};

const menuGroups: Array<{ title: string; items: MenuLink[] }> = [
  {
    title: '主要メニュー',
    items: [
      { path: '/dashboard', label: 'ダッシュボード', icon: <DashboardOutlined /> },
      { path: '/workbench', label: '案件処理入口', icon: <AppstoreOutlined /> },
      { path: '/estimates', label: '見積案件一覧', icon: <FileSearchOutlined /> },
      { path: '/estimates/new', label: '案件作成', icon: <FileSearchOutlined /> },
      { path: '/proofs', label: '校正依頼一覧', icon: <FormOutlined /> }
    ]
  },
  {
    title: 'マスタ管理',
    items: [
      { path: '/masters/customers', label: '顧客マスタ', icon: <DatabaseOutlined /> },
      { path: '/masters/cost-grid-templates', label: '原価計算テンプレート', icon: <DatabaseOutlined /> },
      { path: '/masters/product-types', label: '商品タイプ', icon: <DatabaseOutlined /> },
      { path: '/masters/factories', label: '工場・仕入先マスタ', icon: <DatabaseOutlined /> }
    ]
  },
  {
    title: '設定',
    items: [{ path: '/settings/users', label: 'ユーザー・権限設定', icon: <SettingOutlined /> }]
  }
];

function visibleGroups(user?: PlatformUser) {
  return menuGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => canAccessMenu(item.path, user))
    }))
    .filter((group) => group.items.length > 0);
}

function bottomLinkClass({ isActive }: { isActive: boolean }) {
  return isActive ? 'active' : undefined;
}

export function MobileLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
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

  const groups = useMemo(() => visibleGroups(currentUser), [currentUser]);

  const submitSearch = (value: string) => {
    const caseNo = value.trim();
    if (!caseNo) {
      return;
    }
    setSearchOpen(false);
    navigate(`/estimates/${encodeURIComponent(caseNo)}/calculation`);
  };

  return (
    <div className="mobile-shell">
      <header className="mobile-topbar">
        <Button aria-label="メニュー" icon={<MenuOutlined />} onClick={() => setMenuOpen(true)} />
        <div className="mobile-brand">
          <div className="mobile-brand-mark">QF</div>
          <div className="mobile-brand-text">
            <strong>QuoteFlow</strong>
            <span>{currentUser?.department ?? 'Mobile ERP'} / {currentUser?.roleName ?? '—'}</span>
          </div>
        </div>
        <div>
          <Button aria-label="検索" type="text" icon={<SearchOutlined />} onClick={() => setSearchOpen(true)} />
          <Badge count={3} size="small">
            <Button aria-label="通知" type="text" icon={<BellOutlined />} />
          </Badge>
        </div>
      </header>

      <main className="mobile-content">
        <Outlet />
      </main>

      <nav className="mobile-bottom-nav" aria-label="mobile primary navigation">
        <NavLink to="/dashboard" className={bottomLinkClass}>
          <DashboardOutlined />
          <span>ホーム</span>
        </NavLink>
        <NavLink to="/estimates" className={bottomLinkClass}>
          <FileSearchOutlined />
          <span>見積</span>
        </NavLink>
        <NavLink to="/proofs" className={bottomLinkClass}>
          <FormOutlined />
          <span>校正</span>
        </NavLink>
        <NavLink to="/workbench" className={bottomLinkClass}>
          <AppstoreOutlined />
          <span>案件</span>
        </NavLink>
        <button type="button" className={menuOpen ? 'active' : undefined} onClick={() => setMenuOpen(true)}>
          <MenuOutlined />
          <span>メニュー</span>
        </button>
      </nav>

      <Drawer title="QuoteFlow Mobile" open={menuOpen} placement="left" size="88vw" onClose={() => setMenuOpen(false)}>
        <div className="mobile-menu-list">
          <div className="mobile-brand">
            <Avatar icon={<UserOutlined />} />
            <div className="mobile-brand-text">
              <strong>{currentUser?.displayName ?? 'ログインユーザー'}</strong>
              <span>{currentUser?.roleName ?? '—'}</span>
            </div>
          </div>
          {groups.map((group) => (
            <div className="mobile-menu-group" key={group.title}>
              <h3>{group.title}</h3>
              {group.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) => `mobile-menu-link${isActive ? ' active' : ''}`}
                  onClick={() => setMenuOpen(false)}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
          <div className="mobile-drawer-footer">
            <Typography.Text type="secondary">現在のパス: {location.pathname}</Typography.Text>
            <Button
              onClick={() => {
                clearSession();
                message.success('ログアウトしました');
                navigate('/login', { replace: true });
              }}
            >
              ログアウト
            </Button>
          </div>
        </div>
      </Drawer>

      <Drawer title="案件検索" open={searchOpen} placement="top" size={180} onClose={() => setSearchOpen(false)}>
        <Input.Search
          autoFocus
          allowClear
          enterButton="開く"
          placeholder="案件番号を入力"
          onSearch={submitSearch}
        />
      </Drawer>
    </div>
  );
}
