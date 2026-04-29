import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

const adminUser = {
  userId: 1,
  userNo: 'U0001',
  loginId: 'admin',
  displayName: '管理者',
  roleCode: 'ADMIN',
  roleName: '管理者',
  effectiveRoleCode: 'ADMIN',
  email: 'admin@tcp.local',
  department: 'システム管理',
  status: 'ACTIVE',
  createdAt: '2026-04-27T00:00:00Z',
  updatedAt: '2026-04-27T00:00:00Z'
};

const dashboard = {
  kpis: [
    { title: '見積待ち', value: 2 },
    { title: '校正中', value: 1 }
  ],
  todos: [{ no: 'QF-2026-00001', title: '原価計算', ownerRole: '営業', status: '待対応' }],
  activities: [{ actor: '営業', action: '案件作成', occurredAt: '2026-04-29 10:00' }],
  flowSteps: []
};

const cases = [
  {
    caseId: 1,
    caseNo: 'QF-2026-00001',
    customerName: '株式会社テスト',
    productName: 'アクリルスタンド',
    status: '待概算核价',
    statusLabel: '待概算核价',
    expectedQuantity: 10800,
    expectedDeliveryDate: '2026-05-10'
  }
];

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' }
  });
}

beforeAll(() => {
  class ResizeObserverMock {
    observe() {}
    unobserve() {}
    disconnect() {}
  }

  Object.defineProperty(window, 'ResizeObserver', {
    writable: true,
    value: ResizeObserverMock
  });
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn()
    }))
  });
  Object.defineProperty(window, 'getComputedStyle', {
    writable: true,
    value: vi.fn().mockImplementation(() => ({
      getPropertyValue: () => '0px'
    }))
  });
});

beforeEach(() => {
  window.localStorage.setItem('quoteflow.session', JSON.stringify({ token: 'test-token', user: adminUser }));
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('/api/platform/v1/auth/me')) return jsonResponse(adminUser);
    if (url.includes('/api/core/v1/dashboard')) return jsonResponse(dashboard);
    if (url.includes('/api/core/v1/cases/by-no/')) return jsonResponse(cases[0]);
    if (url.includes('/api/core/v1/cases')) return jsonResponse(cases);
    if (url.includes('/api/quote/v1/cases/1/estimate-detail')) {
      return jsonResponse({
        caseBrief: cases[0],
        currentVersion: { quoteVersionId: 1, versionNo: 'v1.0', status: '現行' },
        versions: [],
        quantityTiers: [],
        costItems: [],
        quoteDocuments: [],
        feedback: []
      });
    }
    if (url.includes('/api/quote/v1/cost-templates')) return jsonResponse([]);
    if (url.includes('/api/quote/v1/cost-grid-templates')) return jsonResponse([]);
    if (url.includes('/api/quote/v1/cases/1/quote-versions')) return jsonResponse([]);
    if (url.includes('/api/quote/v1/cases/1/cost-workbook')) return jsonResponse({ message: 'not found' }, 404);
    return jsonResponse({});
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.pushState({}, '', '/');
});

describe('QuoteFlow mobile shell', () => {
  it('renders dashboard data in the independent mobile app', async () => {
    window.history.pushState({}, '', '/dashboard');
    render(<App />);

    await waitFor(() => expect(screen.getByText('ダッシュボード')).toBeTruthy());
    expect(screen.getByText('見積待ち')).toBeTruthy();
    expect(screen.getByText('QF-2026-00001')).toBeTruthy();
  });

  it('opens the mobile drawer menu without relying on admin layout', async () => {
    window.history.pushState({}, '', '/dashboard');
    render(<App />);

    fireEvent.click(screen.getByLabelText('メニュー'));
    await waitFor(() => expect(screen.getByText('案件処理入口')).toBeTruthy());
    expect(screen.getByText('顧客マスタ')).toBeTruthy();
    expect(screen.getByText('ユーザー・権限設定')).toBeTruthy();
  });

  it('renders mobile case cards and navigates to calculation route', async () => {
    window.history.pushState({}, '', '/estimates');
    render(<App />);

    await waitFor(() => expect(screen.getByText('株式会社テスト / アクリルスタンド')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: '原価計算' }));
    await waitFor(() => expect(window.location.pathname).toBe('/estimates/QF-2026-00001/calculation'));
  });
});
