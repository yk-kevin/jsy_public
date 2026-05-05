import {
  Alert,
  Button,
  Card,
  Col,
  Empty,
  Progress,
  Result,
  Row,
  Segmented,
  Skeleton,
  Space,
  Statistic,
  Table,
  Tag,
  Tooltip,
  Typography
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Link } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import type { BlockingReason, ModuleStatus, PrototypeAction, PrototypeFile, PrototypeStatus, PrototypeViewState, RiskNotice } from '../types';

const { Text, Title, Paragraph } = Typography;

export const PROTOTYPE_ONLY_TEXT = 'Prototype only: まだ実データは保存されません';

export function PrototypeOnlyText() {
  const textRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const node = textRef.current;
    if (!node) return undefined;
    const restoreText = () => {
      if (node.textContent !== PROTOTYPE_ONLY_TEXT) {
        node.textContent = PROTOTYPE_ONLY_TEXT;
      }
    };
    restoreText();
    const observer = new MutationObserver(restoreText);
    observer.observe(node, { characterData: true, childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return (
    <code ref={textRef} className="notranslate" translate="no" lang="ja">
      {PROTOTYPE_ONLY_TEXT}
    </code>
  );
}

const statusColor: Record<PrototypeStatus, string> = {
  done: 'green',
  current: 'blue',
  blocked: 'red',
  pending: 'default',
  warning: 'orange'
};

export function PrototypeStateSelector({ value, onChange }: { value: PrototypeViewState; onChange: (value: PrototypeViewState) => void }) {
  return (
    <Segmented
      size="small"
      value={value}
      options={[
        { label: 'Normal', value: 'normal' },
        { label: 'Loading', value: 'loading' },
        { label: 'Empty', value: 'empty' },
        { label: 'Error', value: 'error' },
        { label: 'Permission', value: 'permission' }
      ]}
      onChange={(next) => onChange(next as PrototypeViewState)}
    />
  );
}

export function PrototypeOnlyAlert() {
  return <Alert type="info" showIcon message={<PrototypeOnlyText />} />;
}

export function StateBoundary({ state, children }: { state: PrototypeViewState; children: ReactNode }) {
  if (state === 'loading') {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 8 }} />
      </Card>
    );
  }
  if (state === 'empty') {
    return (
      <Card>
        <Empty description="この prototype 状態では表示する業務データがありません" />
      </Card>
    );
  }
  if (state === 'error') {
    return <Alert type="error" showIcon message="Prototype API request failed" description="mockApi からの読み込み失敗を想定した表示です。実データは保存されません。" />;
  }
  if (state === 'permission') {
    return <Result status="403" title="permission denied" subTitle="この prototype では現在のロールにアクション権限がない状態を確認できます。" />;
  }
  return <>{children}</>;
}

export function StatusSummary({
  title,
  caseId,
  currentStage,
  nextAction,
  owner,
  completeness
}: {
  title: string;
  caseId?: string;
  currentStage: string;
  nextAction: string;
  owner?: string;
  completeness?: number;
}) {
  return (
    <Card>
      <Row gutter={[16, 16]} align="middle">
        <Col flex="auto">
          <Space direction="vertical" size={4}>
            <Text type="secondary">Phase 1B Frontend Blueprint Prototype</Text>
            <Title level={2} style={{ margin: 0 }}>{title}</Title>
            <Space wrap>
              {caseId ? <Tag color="blue">{caseId}</Tag> : null}
              <Tag color="geekblue">{currentStage}</Tag>
              {owner ? <Tag>{owner}</Tag> : null}
            </Space>
          </Space>
        </Col>
        <Col>
          {typeof completeness === 'number' ? (
            <Progress type="circle" percent={completeness} size={72} />
          ) : (
            <Statistic title="現在ステージ" value={currentStage} />
          )}
        </Col>
      </Row>
      <Alert style={{ marginTop: 16 }} type="success" showIcon message="次のアクション" description={nextAction} />
    </Card>
  );
}

export function BlockingReasons({ blockers = [] }: { blockers?: BlockingReason[] }) {
  if (!blockers.length) {
    return <Alert type="success" showIcon message="ブロック理由はありません" description="この prototype データでは次工程へ進める状態です。" />;
  }
  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      {blockers.map((item) => (
        <Alert
          key={`${item.area}-${item.reason}`}
          type={item.severity === 'error' ? 'error' : item.severity === 'warning' ? 'warning' : 'info'}
          showIcon
          message={item.area}
          description={item.reason}
        />
      ))}
    </Space>
  );
}

export function RiskNotices({ risks = [] }: { risks?: RiskNotice[] }) {
  if (!risks.length) return null;
  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      {risks.map((risk) => (
        <Alert key={risk.title} type="warning" showIcon message={risk.title} description={risk.description} />
      ))}
    </Space>
  );
}

export function DisabledReasonButton({ action }: { action: PrototypeAction }) {
  const button = (
    <Button type={action.danger ? 'default' : 'primary'} danger={action.danger} disabled={Boolean(action.disabledReason)}>
      {action.label}
    </Button>
  );
  return (
    <Space direction="vertical" size={4}>
      {action.disabledReason ? <Tooltip title={action.disabledReason}><span>{button}</span></Tooltip> : button}
      {action.prototypeOnly ? <PrototypeOnlyText /> : null}
      {action.disabledReason ? <Text type="danger">Disabled reason: {action.disabledReason}</Text> : null}
    </Space>
  );
}

export function ActionPanel({ primary, secondary = [] }: { primary: PrototypeAction; secondary?: PrototypeAction[] }) {
  return (
    <Card title="アクション">
      <Space wrap align="start">
        <DisabledReasonButton action={primary} />
        {secondary.map((action) => (
          <DisabledReasonButton key={action.label} action={action} />
        ))}
      </Space>
    </Card>
  );
}

export function ModuleStatusGrid({ modules }: { modules: ModuleStatus[] }) {
  return (
    <Row gutter={[12, 12]}>
      {modules.map((item) => (
        <Col key={item.key} xs={24} md={12} xl={8}>
          <Card size="small">
            <Space direction="vertical" size={4}>
              <Space>
                <Tag color={statusColor[item.status]}>{item.status}</Tag>
                {item.nextUrl ? <Link to={item.nextUrl}>{item.label}</Link> : <Text strong>{item.label}</Text>}
              </Space>
              <Text type="secondary">{item.summary}</Text>
            </Space>
          </Card>
        </Col>
      ))}
    </Row>
  );
}

export function FileListPanel({ files }: { files: PrototypeFile[] }) {
  const columns: ColumnsType<PrototypeFile> = [
    { title: 'ファイル名', dataIndex: 'name' },
    { title: '種別', dataIndex: 'type' },
    { title: '参照元', dataIndex: 'source' },
    { title: 'アップロード日時', dataIndex: 'uploadedAt' },
    { title: 'アップロード者', dataIndex: 'owner' },
    {
      title: 'アクション',
      render: () => (
        <Space>
          <Button size="small">プレビュー</Button>
          <Button size="small">ダウンロード</Button>
          <PrototypeOnlyText />
        </Space>
      )
    }
  ];
  return <Table rowKey="id" size="small" pagination={false} columns={columns} dataSource={files} />;
}

export function KeyValueTable({ data }: { data: Record<string, string | number | boolean | undefined> }) {
  return (
    <Row gutter={[12, 12]}>
      {Object.entries(data).map(([label, value]) => (
        <Col key={label} xs={24} md={12} xl={8}>
          <Card size="small">
            <Text type="secondary">{label}</Text>
            <Paragraph style={{ marginBottom: 0 }}><Text strong>{String(value ?? '-')}</Text></Paragraph>
          </Card>
        </Col>
      ))}
    </Row>
  );
}

export function GenericRecordTable({ rows }: { rows: Array<Record<string, string | number | boolean>> }) {
  const keys = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
  return (
    <Table
      rowKey={(_, index) => String(index)}
      size="small"
      pagination={false}
      columns={keys.map((key) => ({ title: key, dataIndex: key }))}
      dataSource={rows}
    />
  );
}
