import { DownOutlined } from '@ant-design/icons';
import { Button, Dropdown } from 'antd';
import { useNavigate } from 'react-router-dom';

type AdminProofViewKey = 'detail' | 'prepress' | 'factory' | 'receiving';

type AdminProofViewSwitcherProps = {
  proofNo?: string;
  current: AdminProofViewKey;
  status?: string;
  factoryShareStatus?: string;
};

const proofViews: Array<{ key: AdminProofViewKey; label: string; suffix: string }> = [
  { key: 'detail', label: '校正依頼書', suffix: '' },
  { key: 'prepress', label: '制版処理', suffix: '/prepress' },
  { key: 'factory', label: '工場校正サンプル制作', suffix: '/factory' },
  { key: 'receiving', label: 'サンプル受入・仕分け', suffix: '/receiving' }
];

const prepressReachedStatuses = new Set([
  'PLATEMAKING_IN_PROGRESS',
  'PROOF_SAMPLE_IN_PROGRESS',
  'PROOF_SAMPLE_RECEIVING',
  'REPROOF_REQUIRED',
  'PROOF_APPROVED',
  'COMPLETED',
  '制版処理中',
  '校正品制作中',
  '校正品受入・仕分け',
  '済み完結'
]);

const factoryReachedStatuses = new Set([
  'PROOF_SAMPLE_IN_PROGRESS',
  'PROOF_SAMPLE_RECEIVING',
  'REPROOF_REQUIRED',
  'PROOF_APPROVED',
  'COMPLETED',
  '校正品制作中',
  '校正品受入・仕分け',
  '済み完結'
]);

const receivingReachedStatuses = new Set([
  'PROOF_SAMPLE_RECEIVING',
  'REPROOF_REQUIRED',
  'PROOF_APPROVED',
  'COMPLETED',
  '校正品受入・仕分け',
  '済み完結'
]);

function isViewDisabled(key: AdminProofViewKey, current: AdminProofViewKey, status?: string, factoryShareStatus?: string) {
  if (key === current) return true;
  if (key === 'detail') return false;
  if (key === 'prepress') return !prepressReachedStatuses.has(status ?? '');
  if (key === 'factory') return factoryShareStatus !== '工場共有済み' && !factoryReachedStatuses.has(status ?? '');
  if (key === 'receiving') return !receivingReachedStatuses.has(status ?? '');
  return true;
}

export function AdminProofViewSwitcher({ proofNo, current, status, factoryShareStatus }: AdminProofViewSwitcherProps) {
  const navigate = useNavigate();
  if (!proofNo) return null;

  const basePath = `/proofs/${encodeURIComponent(proofNo)}`;
  const currentLabel = proofViews.find((view) => view.key === current)?.label ?? '校正';

  return (
    <Dropdown
      menu={{
        items: proofViews.map((view) => ({
          key: view.key,
          disabled: isViewDisabled(view.key, current, status, factoryShareStatus),
          label: <span data-testid={`admin-proof-view-menu-${view.key}`}>{view.label}</span>
        })),
        onClick: ({ key }) => {
          const view = proofViews.find((item) => item.key === key);
          if (view && view.key !== current) {
            navigate(`${basePath}${view.suffix}`);
          }
        }
      }}
      trigger={['click']}
    >
      <Button size="small" data-testid="admin-proof-view-switcher">
        管理者ページ切替: {currentLabel} <DownOutlined />
      </Button>
    </Dropdown>
  );
}
