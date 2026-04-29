import { EyeOutlined, UploadOutlined } from '@ant-design/icons';
import type { GridTemplate, GridTemplateCell, GridTemplateDetail, GridTemplateOutputMapping } from '@tcp/api-client';
import type { TableColumnsType } from 'antd';
import { Alert, Button, Descriptions, Empty, Modal, Space, Spin, Table, Tabs, Tag, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { can, currentUser } from '../../auth/permissions';
import { PageHeader } from '../../components/PageHeader';
import { platformClient } from '../../services/platformClient';

const blank = '-';

function statusColor(status: string) {
  if (status === 'PUBLISHED') {
    return 'green';
  }
  if (status === 'DRAFT') {
    return 'gold';
  }
  return 'default';
}

function visibilityColor(visibility: string) {
  return visibility === 'PUBLIC' ? 'blue' : 'default';
}

function text(value?: string | number | null) {
  if (value === undefined || value === null || value === '') {
    return blank;
  }
  return String(value);
}

export function CostGridTemplateMasterPage() {
  const [templates, setTemplates] = useState<GridTemplate[]>([]);
  const [detail, setDetail] = useState<GridTemplateDetail>();
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [publishingId, setPublishingId] = useState<number>();
  const [error, setError] = useState('');
  const user = currentUser();
  const canPublish = can('publishCostGridTemplates', user);

  async function load() {
    setLoading(true);
    setError('');
    try {
      setTemplates(await platformClient.listCostGridTemplates());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '原価計算テンプレートを取得できませんでした。');
      setTemplates([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const openDetail = async (templateVersionId: number) => {
    setDetailLoading(true);
    try {
      setDetail(await platformClient.getCostGridTemplate(templateVersionId));
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : 'テンプレート構造を取得できませんでした。');
    } finally {
      setDetailLoading(false);
    }
  };

  const publishTemplate = async (template: GridTemplate) => {
    Modal.confirm({
      title: 'テンプレートを公開しますか',
      content: `${template.templateName} / ${template.versionNo}`,
      okText: '公開',
      cancelText: 'キャンセル',
      onOk: async () => {
        setPublishingId(template.templateVersionId);
        try {
          await platformClient.publishCostGridTemplate(template.templateVersionId);
          message.success('テンプレートを公開しました。');
          await load();
          if (detail?.template.templateVersionId === template.templateVersionId) {
            setDetail(await platformClient.getCostGridTemplate(template.templateVersionId));
          }
        } catch (caught) {
          message.error(caught instanceof Error ? caught.message : 'テンプレート公開に失敗しました。');
        } finally {
          setPublishingId(undefined);
        }
      }
    });
  };

  const columns: TableColumnsType<GridTemplate> = [
    {
      title: 'テンプレート名',
      dataIndex: 'templateName',
      width: 240,
      render: (value, record) => (
        <Space orientation="vertical" size={0}>
          <strong>{text(value)}</strong>
          <span className="muted">ID: {record.templateVersionId}</span>
        </Space>
      )
    },
    { title: '商品タイプ', dataIndex: 'productType', width: 160, render: text },
    { title: '版', dataIndex: 'versionNo', width: 90, render: text },
    { title: '状態', dataIndex: 'status', width: 120, render: (value: string) => <Tag color={statusColor(value)}>{value}</Tag> },
    { title: '公開範囲', dataIndex: 'visibility', width: 120, render: (value: string) => <Tag color={visibilityColor(value)}>{value}</Tag> },
    { title: 'owner', dataIndex: 'ownerUserId', width: 100, render: text },
    { title: 'parent', dataIndex: 'parentTemplateVersionId', width: 100, render: text },
    { title: '更新日時', dataIndex: 'updatedAt', width: 190, render: text },
    {
      title: '操作',
      key: 'actions',
      fixed: 'right',
      width: 180,
      render: (_, record) => (
        <Space>
          <Button icon={<EyeOutlined />} size="small" loading={detailLoading} onClick={() => void openDetail(record.templateVersionId)}>
            構造
          </Button>
          <Button
            type="primary"
            icon={<UploadOutlined />}
            size="small"
            loading={publishingId === record.templateVersionId}
            disabled={!canPublish || record.status !== 'DRAFT' || Boolean(publishingId)}
            onClick={() => void publishTemplate(record)}
          >
            公開
          </Button>
        </Space>
      )
    }
  ];

  const groups = useMemo(() => {
    const publicPublished = templates.filter((template) => template.status === 'PUBLISHED' && template.visibility === 'PUBLIC');
    const myDrafts = templates.filter((template) => template.status === 'DRAFT' && template.ownerUserId === user?.userId);
    const pendingDrafts = templates.filter((template) => template.status === 'DRAFT');
    return [
      { key: 'public', label: `公共テンプレート (${publicPublished.length})`, data: publicPublished },
      { key: 'mine', label: `自分の草稿 (${myDrafts.length})`, data: myDrafts },
      ...(canPublish ? [{ key: 'pending', label: `公開待ち (${pendingDrafts.length})`, data: pendingDrafts }] : []),
      { key: 'all', label: `すべて (${templates.length})`, data: templates }
    ];
  }, [canPublish, templates, user?.userId]);

  const tableFor = (data: GridTemplate[]) =>
    data.length ? (
      <Table rowKey="templateVersionId" className="qf-card" size="small" columns={columns} dataSource={data} scroll={{ x: 1300 }} />
    ) : (
      <Empty description="テンプレートがありません" />
    );

  return (
    <div className="page">
      <PageHeader title="原価計算テンプレート" breadcrumb={['QuoteFlow', 'マスタ管理', '原価計算テンプレート']} />
      {error ? <Alert showIcon type="error" title="テンプレート一覧を取得できません" description={error} /> : null}
      <Spin spinning={loading}>
        <Tabs items={groups.map((group) => ({ key: group.key, label: group.label, children: tableFor(group.data) }))} />
      </Spin>
      <TemplateDetailModal detail={detail} loading={detailLoading} onClose={() => setDetail(undefined)} />
    </div>
  );
}

function TemplateDetailModal({ detail, loading, onClose }: { detail?: GridTemplateDetail; loading: boolean; onClose: () => void }) {
  const cellColumns: TableColumnsType<GridTemplateCell> = [
    { title: 'cell', dataIndex: 'cellRef', width: 90 },
    { title: 'row key', dataIndex: 'rowKey', width: 140 },
    { title: 'column key', dataIndex: 'columnKey', width: 120 },
    { title: 'role', dataIndex: 'cellRole', width: 100 },
    { title: 'type', dataIndex: 'valueType', width: 100 },
    { title: 'default', dataIndex: 'defaultValue', width: 160, render: text },
    { title: 'formula', dataIndex: 'formulaText', width: 240, render: text },
    { title: 'editable', dataIndex: 'editable', width: 90, render: (value: boolean) => <Tag color={value ? 'blue' : 'default'}>{String(value)}</Tag> },
    { title: 'sensitive', dataIndex: 'sensitive', width: 100, render: (value: boolean) => <Tag color={value ? 'red' : 'default'}>{String(value)}</Tag> }
  ];
  const mappingColumns: TableColumnsType<GridTemplateOutputMapping> = [
    { title: 'target scope', dataIndex: 'targetScope', width: 170 },
    { title: 'target field', dataIndex: 'targetField', width: 140 },
    { title: 'source sheet', dataIndex: 'sourceSheetName', width: 160 },
    { title: 'source cell', dataIndex: 'sourceCellRef', width: 120 },
    { title: 'value type', dataIndex: 'valueType', width: 120 },
    { title: 'sensitive', dataIndex: 'sensitive', width: 110, render: (value: boolean) => <Tag color={value ? 'red' : 'default'}>{String(value)}</Tag> }
  ];

  return (
    <Modal title="テンプレート構造" open={Boolean(detail) || loading} width={1100} footer={null} onCancel={onClose}>
      <Spin spinning={loading}>
        {detail ? (
          <Space orientation="vertical" size={16} style={{ width: '100%' }}>
            <Descriptions column={3} size="small" bordered>
              <Descriptions.Item label="テンプレート">{detail.template.templateName}</Descriptions.Item>
              <Descriptions.Item label="商品タイプ">{text(detail.template.productType)}</Descriptions.Item>
              <Descriptions.Item label="版">{detail.template.versionNo}</Descriptions.Item>
              <Descriptions.Item label="状態">
                <Tag color={statusColor(detail.template.status)}>{detail.template.status}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="公開範囲">
                <Tag color={visibilityColor(detail.template.visibility)}>{detail.template.visibility}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="owner">{text(detail.template.ownerUserId)}</Descriptions.Item>
            </Descriptions>
            <Tabs
              items={[
                {
                  key: 'output-mappings',
                  label: '输出映射',
                  children: (detail.mappings ?? []).length ? (
                    <Table rowKey="mappingId" size="small" columns={mappingColumns} dataSource={detail.mappings ?? []} pagination={false} scroll={{ x: 900 }} />
                  ) : (
                    <Empty description="输出映射がありません" />
                  )
                },
                ...detail.sheets.map((sheet) => ({
                  key: sheet.sheetName,
                  label: `${sheet.sheetName} (${sheet.sheetRole})`,
                  children: (
                    <Space orientation="vertical" size={12} style={{ width: '100%' }}>
                      <Descriptions column={3} size="small">
                        <Descriptions.Item label="rows">{sheet.rows.length}</Descriptions.Item>
                        <Descriptions.Item label="columns">{sheet.columns.length}</Descriptions.Item>
                        <Descriptions.Item label="cells">{sheet.cells.length}</Descriptions.Item>
                      </Descriptions>
                      <Table rowKey="id" size="small" columns={cellColumns} dataSource={sheet.cells} pagination={{ pageSize: 20 }} scroll={{ x: 1250 }} />
                    </Space>
                  )
                }))
              ]}
            />
          </Space>
        ) : (
          <Empty description="テンプレートを選択してください" />
        )}
      </Spin>
    </Modal>
  );
}
