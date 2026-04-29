import { EyeOutlined } from '@ant-design/icons';
import type { GridTemplate, GridTemplateDetail } from '@tcp/api-client';
import { Alert, Button, Card, Empty, Modal, Space, Table, Tabs, Tag, message } from 'antd';
import { useEffect, useState } from 'react';
import { PermissionButton } from '../../auth/permissions';
import { DataRows } from '../../components/DataRows';
import { EntityCard } from '../../components/EntityCard';
import { MobilePage } from '../../components/MobilePage';
import { platformClient } from '../../services/platformClient';

export function CostGridTemplateMasterPage() {
  const [templates, setTemplates] = useState<GridTemplate[]>([]);
  const [detail, setDetail] = useState<GridTemplateDetail>();
  const [loading, setLoading] = useState(true);

  async function load() {
    setTemplates(await platformClient.listCostGridTemplates());
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : 'テンプレート取得に失敗しました')).finally(() => setLoading(false));
  }, []);

  async function openDetail(templateVersionId: number) {
    setDetail(await platformClient.getCostGridTemplate(templateVersionId));
  }

  async function publish(templateVersionId: number) {
    await platformClient.publishCostGridTemplate(templateVersionId);
    await load();
    message.success('テンプレートを公開しました');
  }

  return (
    <MobilePage title="原価計算テンプレート" breadcrumb={['QuoteFlow', 'マスタ管理']} loading={loading}>
      <Alert showIcon type="info" title="モバイルでは構造確認と公開操作を中心に扱います。原価計算の実編集は案件画面の Grid で行います。" />
      <div className="mobile-card-grid">
        {templates.map((item) => (
          <EntityCard key={item.templateVersionId} title={item.templateName} subtitle={`${item.productType ?? '—'} / ${item.versionNo}`} status={item.status} meta={<><span>{item.visibility}</span><span>ID {item.templateVersionId}</span></>}>
            <Space wrap>
              <Button icon={<EyeOutlined />} onClick={() => void openDetail(item.templateVersionId)}>構造</Button>
              <PermissionButton permission="publishCostGridTemplates" disabled={item.status === 'PUBLISHED'} onClick={() => void publish(item.templateVersionId)}>公開</PermissionButton>
            </Space>
          </EntityCard>
        ))}
        {!templates.length ? <Empty description="テンプレートがありません" /> : null}
      </div>
      <Modal title="テンプレート構造" open={Boolean(detail)} width="92vw" footer={null} onCancel={() => setDetail(undefined)}>
        {detail ? (
          <Space orientation="vertical" className="full-width">
            <Card size="small">
              <DataRows rows={[
                { label: 'テンプレート', value: detail.template.templateName },
                { label: '商品タイプ', value: detail.template.productType ?? '—' },
                { label: '状態', value: <Tag>{detail.template.status}</Tag> }
              ]} />
            </Card>
            <Tabs items={detail.sheets.map((sheet) => ({
              key: String(sheet.id),
              label: sheet.sheetName,
              children: (
                <Table rowKey="id" size="small" columns={[
                  { title: 'セル', dataIndex: 'cellRef' },
                  { title: '行', dataIndex: 'rowKey' },
                  { title: '列', dataIndex: 'columnKey' },
                  { title: '種別', dataIndex: 'cellRole' },
                  { title: '式', dataIndex: 'formulaText' },
                  { title: '編集', dataIndex: 'editable', render: (value: boolean) => value ? '可' : '不可' }
                ]} dataSource={sheet.cells} pagination={{ pageSize: 20 }} scroll={{ x: 980 }} />
              )
            }))} />
          </Space>
        ) : null}
      </Modal>
    </MobilePage>
  );
}
