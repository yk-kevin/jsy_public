import { PlusOutlined } from '@ant-design/icons';
import type {
  PlatformFactory,
  PlatformPart,
  PlatformPartFactoryCapability,
  PlatformPartMaterialAttribute,
  PlatformPartPrintAttribute,
  PlatformPartProcessAttribute,
  PlatformPartSizeAttribute,
  PlatformPartSourceOption
} from '@tcp/api-client';
import { Button, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Spin, Table, Tabs, Tag, message } from 'antd';
import type { TableColumnsType } from 'antd';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/PageHeader';
import { useDropdownOptions } from '../../hooks/useDropdownOptions';
import { platformClient } from '../../services/platformClient';

type AttributeKind = 'material' | 'size' | 'print' | 'process' | 'factory';

export function PartMaterialMasterPage() {
  const navigate = useNavigate();
  const [parts, setParts] = useState<PlatformPart[]>([]);
  const [profiles, setProfiles] = useState<PlatformPartSourceOption[]>([]);

  async function load() {
    const [partRows, profileRows] = await Promise.all([
      platformClient.listParts(),
      platformClient.listPartSourceOptions()
    ]);
    setParts(partRows);
    setProfiles(profileRows);
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '部材・材料マスタの取得に失敗しました'));
  }, []);

  return (
    <div className="page">
      <PageHeader
        title="部材・材料マスタ"
        breadcrumb={['SalesOne', 'マスタ管理', '原価計算マスタ', '部材・材料マスタ']}
        actions={<Button type="primary" onClick={() => navigate('/masters/parts-materials/new')}>新規部材</Button>}
      />
      <Table
        rowKey="partId"
        className="qf-card"
        columns={[
          { title: '部材コード', dataIndex: 'partCode' },
          { title: '部材名称', dataIndex: 'partName' },
          { title: '既定材料', render: (_: unknown, record: PlatformPart) => profiles.find((item) => item.partId === record.partId)?.defaultMaterialName ?? '-' },
          { title: '既定工場', render: (_: unknown, record: PlatformPart) => profiles.find((item) => item.partId === record.partId)?.defaultProcessorName ?? '-' },
          { title: '既定単位', dataIndex: 'defaultUnit', render: (value?: string) => value ?? '-' },
          { title: '既定単価', dataIndex: 'defaultUnitPrice', render: (value?: number) => value == null ? '-' : Math.round(Number(value)).toLocaleString() },
          { title: '表示順', dataIndex: 'sortOrder' },
          { title: '状態', dataIndex: 'status', render: (status: string) => <Tag color={status === 'ACTIVE' ? 'green' : 'default'}>{status}</Tag> },
          {
            title: 'アクション',
            fixed: 'right' as const,
            width: 170,
            render: (_: unknown, record: PlatformPart) => (
              <Space>
                <Button onClick={() => navigate(`/masters/parts-materials/${record.partId}`)}>詳細編集</Button>
                <Popconfirm
                  title="この部材を削除しますか?"
                  okText="削除"
                  cancelText="キャンセル"
                  onConfirm={async () => {
                    await platformClient.deletePart(record.partId);
                    message.success('部材を削除しました');
                    await load();
                  }}
                >
                  <Button danger>削除</Button>
                </Popconfirm>
              </Space>
            )
          }
        ]}
        dataSource={parts}
        scroll={{ x: 1180 }}
      />
    </div>
  );
}

export function PartMaterialDetailPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { partId } = useParams();
  const isNew = partId === 'new' || location.pathname.endsWith('/new');
  const numericPartId = Number(partId);
  const [part, setPart] = useState<PlatformPart>();
  const [parts, setParts] = useState<PlatformPart[]>([]);
  const [materials, setMaterials] = useState<PlatformPartMaterialAttribute[]>([]);
  const [sizes, setSizes] = useState<PlatformPartSizeAttribute[]>([]);
  const [prints, setPrints] = useState<PlatformPartPrintAttribute[]>([]);
  const [processes, setProcesses] = useState<PlatformPartProcessAttribute[]>([]);
  const [factories, setFactories] = useState<PlatformPartFactoryCapability[]>([]);
  const [factoryMasters, setFactoryMasters] = useState<PlatformFactory[]>([]);
  const [loading, setLoading] = useState(!isNew);
  const [modalKind, setModalKind] = useState<AttributeKind>();
  const [form] = Form.useForm();
  const [attributeForm] = Form.useForm();
  const { options: statusOptions } = useDropdownOptions('common.status');

  async function load() {
    const [partRows, factoryRows] = await Promise.all([
      platformClient.listParts(),
      platformClient.listFactories()
    ]);
    setParts(partRows);
    setFactoryMasters(factoryRows.filter((item) => item.status === 'ACTIVE'));
    if (isNew || !numericPartId) {
      form.setFieldsValue({ status: 'ACTIVE' });
      setLoading(false);
      return;
    }
    const current = partRows.find((item) => item.partId === numericPartId);
    if (!current) {
      throw new Error('部材が見つかりません');
    }
    setPart(current);
    form.setFieldsValue(current);
    const [materialRows, sizeRows, printRows, processRows, factoryCapabilities] = await Promise.all([
      platformClient.listPartMaterials(numericPartId),
      platformClient.listPartSizes(numericPartId),
      platformClient.listPartPrints(numericPartId),
      platformClient.listPartProcesses(numericPartId),
      platformClient.listPartFactoryCapabilities(numericPartId)
    ]);
    setMaterials(materialRows);
    setSizes(sizeRows);
    setPrints(printRows);
    setProcesses(processRows);
    setFactories(factoryCapabilities);
    setLoading(false);
  }

  useEffect(() => {
    void load().catch((caught) => {
      setLoading(false);
      message.error(caught instanceof Error ? caught.message : '部材詳細の取得に失敗しました');
    });
  }, [partId]);

  async function savePart(values: Partial<PlatformPart>) {
    const saved = isNew
      ? await platformClient.createPart(values as Partial<PlatformPart> & { partName: string })
      : await platformClient.updatePart(numericPartId, values);
    setPart(saved);
    form.setFieldsValue(saved);
    message.success('部材を保存しました');
    if (isNew) {
      navigate(`/masters/parts-materials/${saved.partId}`, { replace: true });
    }
  }

  function openAttribute(kind: AttributeKind) {
    attributeForm.resetFields();
    attributeForm.setFieldsValue({ status: 'ACTIVE' });
    setModalKind(kind);
  }

  async function reloadAttributes() {
    if (!part) return;
    const [materialRows, sizeRows, printRows, processRows, factoryCapabilities] = await Promise.all([
      platformClient.listPartMaterials(part.partId),
      platformClient.listPartSizes(part.partId),
      platformClient.listPartPrints(part.partId),
      platformClient.listPartProcesses(part.partId),
      platformClient.listPartFactoryCapabilities(part.partId)
    ]);
    setMaterials(materialRows);
    setSizes(sizeRows);
    setPrints(printRows);
    setProcesses(processRows);
    setFactories(factoryCapabilities);
  }

  async function saveAttribute(values: Record<string, unknown>) {
    if (!part || !modalKind) return;
    if (modalKind === 'material') {
      await platformClient.createPartMaterial(part.partId, values as Partial<PlatformPartMaterialAttribute> & { materialName: string });
    }
    if (modalKind === 'size') {
      await platformClient.createPartSize(part.partId, values as Partial<PlatformPartSizeAttribute> & { sizeText: string });
    }
    if (modalKind === 'print') {
      await platformClient.createPartPrint(part.partId, values as Partial<PlatformPartPrintAttribute> & { printSpecText: string });
    }
    if (modalKind === 'process') {
      await platformClient.createPartProcess(part.partId, values as Partial<PlatformPartProcessAttribute> & { processName: string });
    }
    if (modalKind === 'factory') {
      await platformClient.createPartFactoryCapability(part.partId, values as { factoryId: number; processName?: string; sortOrder: number; status: string; remark?: string });
    }
    message.success('明細を保存しました');
    setModalKind(undefined);
    attributeForm.resetFields();
    await reloadAttributes();
  }

  if (loading) {
    return (
      <div className="page">
        <PageHeader title="部材・材料マスタ詳細" breadcrumb={['SalesOne', 'マスタ管理', '原価計算マスタ', String(partId)]} actions={<Button onClick={() => navigate('/masters/parts-materials')}>一覧へ戻る</Button>} />
        <section className="qf-card"><Spin /></section>
      </div>
    );
  }

  const parentPartOptions = parts
    .filter((item) => item.partId !== part?.partId)
    .map((item) => ({ value: item.partId, label: item.partName }));
  const factoryOptions = factoryMasters.map((item) => ({ value: item.factoryId, label: item.factoryName }));
  const canEditChildren = Boolean(part);

  return (
    <div className="page">
      <PageHeader
        title={isNew ? '部材・材料マスタ新規作成' : '部材・材料マスタ詳細'}
        breadcrumb={['SalesOne', 'マスタ管理', '原価計算マスタ', isNew ? '新規' : part?.partName ?? String(partId)]}
        actions={<Button onClick={() => navigate('/masters/parts-materials')}>一覧へ戻る</Button>}
      />
      <section className="qf-card customer-detail-shell">
        <Tabs
          className="customer-detail-tabs"
          items={[
            {
              key: 'basic',
              label: '基本情報',
              children: (
                <Form form={form} layout="vertical" onFinish={savePart}>
                  <div className="customer-detail-form-grid">
                    <div className="customer-detail-form-section">
                      <div className="module-section-title"><span>部材識別</span></div>
                      <div className="two-form-column">
                        <Form.Item label="部材コード" name="partCode"><Input placeholder="未入力の場合は自動採番" /></Form.Item>
                        <Form.Item label="部材名" name="partName" rules={[{ required: true }]}><Input /></Form.Item>
                        <Form.Item label="親部材" name="parentPartId"><Select allowClear options={parentPartOptions} /></Form.Item>
                        <Form.Item label="状態" name="status"><Select options={statusOptions} /></Form.Item>
                        <Form.Item label="既定単位" name="defaultUnit"><Input /></Form.Item>
                        <Form.Item label="既定単価" name="defaultUnitPrice"><InputNumber min={0} precision={0} style={{ width: '100%' }} /></Form.Item>
                        <Form.Item label="発注数量ルール" name="defaultOrderQtyFormula"><Input placeholder="発注数量+500" /></Form.Item>
                        <Form.Item label="表示順" name="sortOrder"><InputNumber min={0} precision={0} style={{ width: '100%' }} /></Form.Item>
                      </div>
                      <Form.Item label="備考" name="remark"><Input.TextArea rows={3} /></Form.Item>
                    </div>
                  </div>
                  <div className="customer-detail-actions">
                    <Button type="primary" htmlType="submit">部材を保存</Button>
                  </div>
                </Form>
              )
            },
            ...(canEditChildren
              ? [
                  {
                    key: 'materials',
                    label: '材料',
                    children: (
                      <AttributeTable
                        buttonText="材料を追加"
                        onAdd={() => openAttribute('material')}
                        rowKey="partMaterialId"
                        data={materials}
                        columns={[
                          { title: '材料名称', dataIndex: 'materialName' },
                          { title: '仕様説明', dataIndex: 'materialSpec', render: (value?: string) => value ?? '-' },
                          { title: '単位', dataIndex: 'unit', render: (value?: string) => value ?? '-' },
                          { title: '単価', dataIndex: 'unitPrice', render: (value?: number) => value == null ? '-' : Math.round(Number(value)).toLocaleString() },
                          { title: '表示順', dataIndex: 'sortOrder' },
                          { title: '状態', dataIndex: 'status', render: statusTag },
                          { title: 'アクション', render: (_: unknown, record: PlatformPartMaterialAttribute) => <DeleteButton onConfirm={async () => { await platformClient.deletePartMaterial(record.partMaterialId); await reloadAttributes(); }} /> }
                        ]}
                      />
                    )
                  },
                  {
                    key: 'sizes',
                    label: 'サイズ',
                    children: (
                      <AttributeTable
                        buttonText="サイズを追加"
                        onAdd={() => openAttribute('size')}
                        rowKey="partSizeOptionId"
                        data={sizes}
                        columns={[
                          { title: 'サイズ説明', dataIndex: 'sizeText' },
                          { title: '縦', dataIndex: 'verticalMm', render: (value?: number) => value ?? '-' },
                          { title: '横', dataIndex: 'horizontalMm', render: (value?: number) => value ?? '-' },
                          { title: '高さ', dataIndex: 'heightMm', render: (value?: number) => value ?? '-' },
                          { title: '単位', dataIndex: 'unit', render: (value?: string) => value ?? '-' },
                          { title: '表示順', dataIndex: 'sortOrder' },
                          { title: '状態', dataIndex: 'status', render: statusTag },
                          { title: 'アクション', render: (_: unknown, record: PlatformPartSizeAttribute) => <DeleteButton onConfirm={async () => { await platformClient.deletePartSize(record.partSizeOptionId); await reloadAttributes(); }} /> }
                        ]}
                      />
                    )
                  },
                  {
                    key: 'prints',
                    label: '印刷色',
                    children: (
                      <AttributeTable
                        buttonText="印刷色を追加"
                        onAdd={() => openAttribute('print')}
                        rowKey="partPrintSpecId"
                        data={prints}
                        columns={[
                          { title: '印刷説明', dataIndex: 'printSpecText' },
                          { title: '表面色', dataIndex: 'frontColor', render: (value?: string) => value ?? '-' },
                          { title: '背面色', dataIndex: 'backColor', render: (value?: string) => value ?? '-' },
                          { title: '表示順', dataIndex: 'sortOrder' },
                          { title: '状態', dataIndex: 'status', render: statusTag },
                          { title: 'アクション', render: (_: unknown, record: PlatformPartPrintAttribute) => <DeleteButton onConfirm={async () => { await platformClient.deletePartPrint(record.partPrintSpecId); await reloadAttributes(); }} /> }
                        ]}
                      />
                    )
                  },
                  {
                    key: 'processes',
                    label: '加工',
                    children: (
                      <AttributeTable
                        buttonText="加工を追加"
                        onAdd={() => openAttribute('process')}
                        rowKey="partProcessId"
                        data={processes}
                        columns={[
                          { title: '加工名称', dataIndex: 'processName' },
                          { title: '分類', dataIndex: 'processCategory', render: (value?: string) => value ?? '-' },
                          { title: '単位', dataIndex: 'unit', render: (value?: string) => value ?? '-' },
                          { title: '単価', dataIndex: 'unitPrice', render: (value?: number) => value == null ? '-' : Math.round(Number(value)).toLocaleString() },
                          { title: '表示順', dataIndex: 'sortOrder' },
                          { title: '状態', dataIndex: 'status', render: statusTag },
                          { title: 'アクション', render: (_: unknown, record: PlatformPartProcessAttribute) => <DeleteButton onConfirm={async () => { await platformClient.deletePartProcess(record.partProcessId); await reloadAttributes(); }} /> }
                        ]}
                      />
                    )
                  },
                  {
                    key: 'factories',
                    label: '可加工工場',
                    children: (
                      <AttributeTable
                        buttonText="工場を追加"
                        onAdd={() => openAttribute('factory')}
                        rowKey="partFactoryCapabilityId"
                        data={factories}
                        columns={[
                          { title: '工場', dataIndex: 'processorName' },
                          { title: '加工説明', dataIndex: 'processName', render: (value?: string) => value ?? '-' },
                          { title: '表示順', dataIndex: 'sortOrder' },
                          { title: '状態', dataIndex: 'status', render: statusTag },
                          { title: 'アクション', render: (_: unknown, record: PlatformPartFactoryCapability) => <DeleteButton onConfirm={async () => { if (record.partFactoryCapabilityId) await platformClient.deletePartFactoryCapability(record.partFactoryCapabilityId); await reloadAttributes(); }} /> }
                        ]}
                      />
                    )
                  }
                ]
              : [])
          ]}
        />
      </section>
      <Modal
        title={modalTitle(modalKind)}
        open={Boolean(modalKind)}
        onCancel={() => setModalKind(undefined)}
        onOk={() => attributeForm.submit()}
        okText="保存"
        cancelText="キャンセル"
        destroyOnHidden
        forceRender
      >
        <Form form={attributeForm} layout="vertical" onFinish={saveAttribute}>
          {modalKind === 'material' ? (
            <>
              <Form.Item label="材料名称" name="materialName" rules={[{ required: true }]}><Input /></Form.Item>
              <Form.Item label="仕様説明" name="materialSpec"><Input /></Form.Item>
              <div className="two-form-column">
                <Form.Item label="単位" name="unit"><Input /></Form.Item>
                <Form.Item label="単価" name="unitPrice"><InputNumber min={0} precision={0} style={{ width: '100%' }} /></Form.Item>
              </div>
            </>
          ) : null}
          {modalKind === 'size' ? (
            <>
              <Form.Item label="サイズ説明" name="sizeText" rules={[{ required: true }]}><Input placeholder="W50×H70mm" /></Form.Item>
              <div className="two-form-column">
                <Form.Item label="縦" name="verticalMm"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
                <Form.Item label="横" name="horizontalMm"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
                <Form.Item label="高さ" name="heightMm"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
                <Form.Item label="単位" name="unit"><Input placeholder="mm" /></Form.Item>
              </div>
            </>
          ) : null}
          {modalKind === 'print' ? (
            <>
              <Form.Item label="印刷説明" name="printSpecText" rules={[{ required: true }]}><Input placeholder="4C+白" /></Form.Item>
              <div className="two-form-column">
                <Form.Item label="表面色" name="frontColor"><Input /></Form.Item>
                <Form.Item label="背面色" name="backColor"><Input /></Form.Item>
              </div>
            </>
          ) : null}
          {modalKind === 'process' ? (
            <>
              <Form.Item label="加工名称" name="processName" rules={[{ required: true }]}><Input /></Form.Item>
              <div className="two-form-column">
                <Form.Item label="分類" name="processCategory"><Input /></Form.Item>
                <Form.Item label="単位" name="unit"><Input /></Form.Item>
                <Form.Item label="単価" name="unitPrice"><InputNumber min={0} precision={0} style={{ width: '100%' }} /></Form.Item>
              </div>
            </>
          ) : null}
          {modalKind === 'factory' ? (
            <>
              <Form.Item label="工場" name="factoryId" rules={[{ required: true }]}><Select showSearch optionFilterProp="label" options={factoryOptions} /></Form.Item>
              <Form.Item label="加工説明" name="processName"><Input /></Form.Item>
            </>
          ) : null}
          <div className="two-form-column">
            <Form.Item label="表示順" name="sortOrder"><InputNumber min={0} precision={0} style={{ width: '100%' }} /></Form.Item>
            <Form.Item label="状態" name="status"><Select options={statusOptions} /></Form.Item>
          </div>
          <Form.Item label="備考" name="remark"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

function AttributeTable<T extends object>({ buttonText, onAdd, rowKey, data, columns }: { buttonText: string; onAdd: () => void; rowKey: string; data: T[]; columns: TableColumnsType<T> }) {
  return (
    <>
      <div className="customer-detail-actions">
        <Button type="primary" icon={<PlusOutlined />} onClick={onAdd}>{buttonText}</Button>
      </div>
      <Table<T> rowKey={rowKey} size="small" pagination={false} dataSource={data} columns={columns} />
    </>
  );
}

function DeleteButton({ onConfirm }: { onConfirm: () => Promise<void> }) {
  return (
    <Popconfirm title="この明細を削除しますか?" okText="削除" cancelText="キャンセル" onConfirm={onConfirm}>
      <Button danger size="small">削除</Button>
    </Popconfirm>
  );
}

function statusTag(status: string) {
  return <Tag color={status === 'ACTIVE' ? 'green' : 'default'}>{status}</Tag>;
}

function modalTitle(kind?: AttributeKind) {
  if (kind === 'material') return '材料を追加';
  if (kind === 'size') return 'サイズを追加';
  if (kind === 'print') return '印刷色を追加';
  if (kind === 'process') return '加工を追加';
  if (kind === 'factory') return '工場を追加';
  return '';
}
