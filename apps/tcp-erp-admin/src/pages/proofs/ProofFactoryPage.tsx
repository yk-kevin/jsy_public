import { DeleteOutlined, DownloadOutlined, DownOutlined, PlusOutlined, RollbackOutlined, SaveOutlined, UpOutlined } from '@ant-design/icons';
import type { BusinessFile, PlatformCustomer, PlatformUser, ProofDetail, ProofRequestForm, ProofRequestFormField, ProofSampleItem, ProofSuppliedMaterial } from '@tcp/api-client';
import { Alert, Button, Card, Checkbox, Descriptions, Empty, Form, Input, InputNumber, Modal, Select, Space, Table, message } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FilePreviewGallery } from '../../components/FilePreviewGallery';
import { PageHeader } from '../../components/PageHeader';
import { StatusTag } from '../../components/StatusTag';
import { currentUser, hasRole } from '../../auth/permissions';
import { platformClient } from '../../services/platformClient';

type ProductionFormItem = {
  sampleItemId?: number;
  producedQuantity?: number;
  discardedQuantity?: number;
  producedAt?: string;
  remark?: string;
};

type SuppliedMaterialFormItem = Partial<ProofSuppliedMaterial>;

type ShipmentFormValues = {
  destinationType?: string;
  recipientName?: string;
  quantity?: number;
  shippedDate?: string;
  trackingNo?: string;
  deliveryCompany?: string;
  remark?: string;
};

type ShipmentDestinationType = 'SALES' | 'CUSTOMER';

type ShipmentRecipientDefaults = Record<ShipmentDestinationType, string>;

const defaultShipmentRecipients: ShipmentRecipientDefaults = {
  SALES: '',
  CUSTOMER: ''
};
const SAMPLE_NOT_REQUIRED = 'SAMPLE_NOT_REQUIRED';
const CARRIED_OVER_LOCKED = 'CARRIED_OVER_LOCKED';

function sampleRequiresProduction(item: ProofSampleItem) {
  return item.status !== SAMPLE_NOT_REQUIRED && item.status !== CARRIED_OVER_LOCKED;
}

function customerSampleFiles(item?: ProofSampleItem) {
  return (item?.files ?? []).filter((file) => ['customer_sample', 'customer_original', 'sample_jpg'].includes(file.fileType));
}

function prepressDesignFiles(item?: ProofSampleItem) {
  return (item?.files ?? []).filter((file) => file.fileType === 'prepress_design');
}

function firstSalesRecipient(users: PlatformUser[]) {
  const salesUser = users
    .filter((item) => item.status !== 'DISABLED' && item.status !== '無効')
    .find((item) => item.roleCode === 'SALES' || item.effectiveRoleCode === 'SALES');
  return salesUser?.displayName ?? '';
}

function customerRecipient(customer: PlatformCustomer | undefined, proof: ProofDetail) {
  return customer?.defaultContact?.contactName || customer?.customerName || proof.main.customerName || '';
}

export function ProofFactoryPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [proof, setProof] = useState<ProofDetail>();
  const [proofFiles, setProofFiles] = useState<BusinessFile[]>([]);
  const [requestForm, setRequestForm] = useState<ProofRequestForm>();
  const [productionForm] = Form.useForm();
  const [shipmentForm] = Form.useForm();
  const [suppliedMaterialForm] = Form.useForm();
  const [proofRequestSheetOpen, setProofRequestSheetOpen] = useState(false);
  const [designMaterialsOpen, setDesignMaterialsOpen] = useState(false);
  const [shipmentRecipientDefaults, setShipmentRecipientDefaults] = useState<ShipmentRecipientDefaults>(defaultShipmentRecipients);

  async function loadProof() {
    if (!id) {
      throw new Error('校正依頼番号が指定されていません。');
    }
    const loaded = await platformClient.getProof(id);
    setProof(loaded);
    const [usersResult, customerResult] = await Promise.allSettled([
      platformClient.listPlatformUsers(),
      loaded.main.customerId ? platformClient.getCustomer(loaded.main.customerId) : Promise.resolve(undefined)
    ]);
    const shipmentDefaults = {
      SALES: usersResult.status === 'fulfilled' ? firstSalesRecipient(usersResult.value) : '',
      CUSTOMER: customerResult.status === 'fulfilled' ? customerRecipient(customerResult.value, loaded) : loaded.main.customerName
    };
    setShipmentRecipientDefaults(shipmentDefaults);
    productionForm.setFieldsValue({
      items: loaded.sampleItems.filter(sampleRequiresProduction).map((item) => ({
        sampleItemId: item.sampleItemId,
        producedQuantity: item.productionResult?.producedQuantity ?? item.plannedQuantity ?? 0,
        discardedQuantity: item.productionResult?.discardedQuantity ?? 0,
        producedAt: item.productionResult?.producedAt ?? dayjs().format('YYYY-MM-DD'),
        remark: item.productionResult?.remark
      }))
    });
    shipmentForm.setFieldsValue({
      destinationType: 'SALES',
      recipientName: shipmentDefaults.SALES,
      quantity: 0,
      shippedDate: dayjs().format('YYYY-MM-DD')
    });
    suppliedMaterialForm.setFieldsValue({
      items: (loaded.suppliedMaterials ?? []).map((item) => ({
        suppliedMaterialId: item.suppliedMaterialId,
        materialName: item.materialName,
        orderTarget: item.orderTarget,
        quantity: item.quantity,
        detailText: item.detailText,
        checked: item.checked,
        sortOrder: item.sortOrder
      }))
    });
    try {
      const [loadedForm, loadedFiles] = await Promise.all([
        platformClient.getProofRequestForm(id),
        platformClient.listBusinessFiles('proof', String(loaded.main.proofRequestId))
      ]);
      setRequestForm(loadedForm);
      setProofFiles(Array.isArray(loadedFiles) ? loadedFiles : []);
    } catch {
      setRequestForm(undefined);
      setProofFiles([]);
      message.warning('校正依頼テンプレート/添付ファイル資料の取得に失敗しました');
    }
  }

  useEffect(() => {
    void loadProof().catch((caught) => message.error(caught instanceof Error ? caught.message : '工場生産情報の取得に失敗しました'));
  }, [id]);

  const main = proof?.main;
  const handoff = proof?.handoff;
  const latestRound = Math.max(...(proof?.rounds ?? []).map((round) => round.roundNo), main?.roundNo ?? 1);
  const readonly = !main || main.roundNo < latestRound || ['REPROOF_REQUIRED', 'PROOF_APPROVED', 'COMPLETED'].includes(main.status);
  const factoryWorking = main?.status === 'PROOF_SAMPLE_IN_PROGRESS';
  const user = currentUser();
  const isFactoryUser = hasRole(user, ['FACTORY']) && !hasRole(user, ['ADMIN', 'SALES', 'SALES_MANAGER', 'PREPRESS']);
  const canEditFactory = hasRole(user, ['ADMIN', 'FACTORY']) && !readonly && factoryWorking && handoff?.factoryShareStatus === '工場共有済み';
  const productionSampleItems = (proof?.sampleItems ?? []).filter(sampleRequiresProduction);
  const noSampleItems = (proof?.sampleItems ?? []).filter((item) => !sampleRequiresProduction(item));

  async function saveProductionResults() {
    if (!canEditFactory) return;
    const values = await productionForm.validateFields();
    let updated: ProofDetail | undefined;
    for (const item of (values.items ?? []) as ProductionFormItem[]) {
      if (!item.sampleItemId) continue;
      updated = await platformClient.saveProofSampleProductionResult(item.sampleItemId, {
        producedQuantity: item.producedQuantity,
        discardedQuantity: item.discardedQuantity,
        producedAt: item.producedAt,
        remark: item.remark
      });
    }
    if (updated) {
      setProof(updated);
      message.success('工場生産結果を保存しました');
    }
  }

  async function createShipment() {
    if (!id || !canEditFactory) return;
    const values = (await shipmentForm.validateFields()) as ShipmentFormValues;
    const quantity = Number(values.quantity ?? 0);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      message.error('パタンごと発送数量を入力してください');
      return;
    }
    if (!productionSampleItems.length) {
      message.error('発送対象のパタンがありません');
      return;
    }
    const updated = await platformClient.createProofSampleShipmentBatch(id, {
      destinationType: values.destinationType ?? 'SALES',
      recipientName: values.recipientName,
      shippedDate: values.shippedDate,
      trackingNo: values.trackingNo,
      deliveryCompany: values.deliveryCompany,
      remark: values.remark,
      items: productionSampleItems.map((item) => ({
        sampleItemId: item.sampleItemId,
        quantity
      }))
    });
    setProof(updated);
    shipmentForm.setFieldsValue({
      destinationType: values.destinationType ?? 'SALES',
      recipientName: values.recipientName,
      shippedDate: values.shippedDate,
      trackingNo: values.trackingNo,
      deliveryCompany: values.deliveryCompany,
      remark: values.remark,
      quantity: 0
    });
    message.success('パタン別の発送記録を保存しました');
  }

  async function completeFactoryProduction() {
    if (!id || !canEditFactory) return;
    try {
      const updated = await platformClient.completeProofFactoryProduction(id);
      setProof(updated);
      message.success('今回分の生産・発送を完了しました。営業側のサンプル受領・配布へ進みます。');
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '生産・発送完了処理に失敗しました');
    }
  }

  async function saveSuppliedMaterials() {
    if (!id || !canEditFactory) return;
    const values = await suppliedMaterialForm.validateFields();
    const updated = await platformClient.saveProofSuppliedMaterials(id, {
      items: ((values.items ?? []) as SuppliedMaterialFormItem[]).map((item, index) => ({
        suppliedMaterialId: item.suppliedMaterialId,
        materialName: item.materialName || '',
        orderTarget: item.orderTarget,
        quantity: item.quantity,
        detailText: item.detailText,
        checked: Boolean(item.checked),
        sortOrder: item.sortOrder ?? (index + 1) * 10
      }))
    });
    setProof(updated);
    suppliedMaterialForm.setFieldsValue({
      items: (updated.suppliedMaterials ?? []).map((item) => ({
        ...item
      }))
    });
    message.success('支給資材リストを保存しました');
  }

  function returnToPrepress() {
    if (!id || !canEditFactory) return;
    let reason = '';
    Modal.confirm({
      title: '制版へ差し戻し',
      content: (
        <Input.TextArea
          rows={4}
          placeholder="例: 白版位置がずれているため、パタンAの白版データ再作成をお願いします。"
          onChange={(event) => {
            reason = event.target.value;
          }}
        />
      ),
      okText: '制版へ戻す',
      cancelText: 'キャンセル',
      onOk: async () => {
        const updated = await platformClient.returnProofToPrepress(id, { reason });
        setProof(updated);
        message.success('制版へ差し戻しました');
      }
    });
  }

  function downloadProofRequestSheet() {
    if (!main || !requestForm) {
      return;
    }
    const lines = [
      requestForm.templateName ?? '校正依頼書',
      `校正依頼番号\t${main.proofNo}`,
      `案件番号\t${main.caseNo}`,
      `顧客\t${main.customerName}`,
      `商品名\t${main.productName}`,
      `希望納期\t${main.plannedDeliveryDate ?? ''}`,
      `予定数量\t${main.plannedQuantity ?? ''}`,
      '',
      ...requestForm.fields.map((field) => `${field.fieldLabel}\t${proofRequestFieldValue(field)}`)
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${main.proofNo}_校正依頼書.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="page">
      <PageHeader
        title="工場生産・発送"
        breadcrumb={['校正管理', id ?? '—', '工場製作・発送']}
        actions={
          <Space wrap>
            <Button disabled={!id} onClick={() => id && navigate(`/proofs/${id}`)}>
              {isFactoryUser ? '閲覧校正デザイン資料' : '戻る校正依頼'}
            </Button>
            <Button icon={<RollbackOutlined />} disabled={!canEditFactory} onClick={() => returnToPrepress()}>制版へ戻す</Button>
            <Button type="primary" disabled={!canEditFactory} onClick={() => void completeFactoryProduction()}>生産・発送完了</Button>
            <Button type="primary" disabled={!id} onClick={() => id && navigate(`/proofs/${id}/receiving`)}>サンプル受領/仕分け</Button>
          </Space>
        }
      />
      <Card className="qf-card">
        <Descriptions column={4} size="small">
          <Descriptions.Item label="校正依頼番号">{main?.proofNo ?? id ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="案件番号">{main?.caseNo ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="顧客">{main?.customerName ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="商品">{main?.productName ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="商品タイプ">{main?.productCategory ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="依頼書分類">{requestForm?.productCategory ?? '汎用'}</Descriptions.Item>
          <Descriptions.Item label="校正回数">第{main?.roundNo ?? '-'}回校正</Descriptions.Item>
          <Descriptions.Item label="制版資料確認">
            {handoff?.prepressMaterialChecked
              ? `確認済み${handoff.prepressMaterialCheckedByName ? ` / ${handoff.prepressMaterialCheckedByName}` : ''}`
              : '未確認'}
          </Descriptions.Item>
          <Descriptions.Item label="工場共有"><StatusTag status={handoff?.factoryShareStatus ?? '未共有'} /></Descriptions.Item>
          <Descriptions.Item label="ステータス"><StatusTag status={main?.status ?? '未着手'} /></Descriptions.Item>
        </Descriptions>
      </Card>
      {!canEditFactory ? (
        <Alert
          type="info"
          showIcon
          title="この画面は現在閲覧モードです。"
          description="最新輪次ではない、工場共有前、または工場確認・生産・発送が完了した後は、生産数と発送記録を編集できません。"
        />
      ) : null}
      <Card
        className="qf-card"
        title="校正依頼書"
        extra={
          <Space wrap>
            <Button icon={<DownloadOutlined />} disabled={!requestForm || !main} onClick={() => downloadProofRequestSheet()}>ダウンロード校正依頼書</Button>
            <Button
              type="text"
              icon={proofRequestSheetOpen ? <UpOutlined /> : <DownOutlined />}
              onClick={() => setProofRequestSheetOpen((open) => !open)}
            >
              {proofRequestSheetOpen ? '折りたたむ' : '展開'}
            </Button>
          </Space>
        }
      >
        {proofRequestSheetOpen ? <ProofRequestReadOnlySheet proof={proof} requestForm={requestForm} files={proofFiles} /> : null}
      </Card>
      <Card
        className="qf-card"
        title="校正デザイン資料"
        extra={
          <Button
            type="text"
            icon={designMaterialsOpen ? <UpOutlined /> : <DownOutlined />}
            onClick={() => setDesignMaterialsOpen((open) => !open)}
          >
            {designMaterialsOpen ? '折りたたむ' : '展開'}
          </Button>
        }
      >
        {designMaterialsOpen ? (
          <div className="proof-card-stack">
            {(proof?.sampleItems ?? []).map((item) => (
              <StyleMaterialCard key={item.sampleItemId} item={item} />
            ))}
            {proof?.sampleItems?.length ? null : <Empty description="まだパタン資料がありません" />}
          </div>
        ) : null}
      </Card>
      <Card
        className="qf-card"
        title="パタン別生産結果"
        extra={<Button type="primary" icon={<SaveOutlined />} disabled={!canEditFactory} onClick={() => void saveProductionResults()}>保存生産数</Button>}
      >
        <Form form={productionForm} layout="vertical" disabled={!canEditFactory}>
          <Form.List name="items">
            {(fields) => (
              <div className="proof-card-stack">
                {fields.map((field) => {
                  const item = productionSampleItems[field.name];
                  return (
                    <div className="proof-production-row" key={field.key}>
                      <Form.Item name={[field.name, 'sampleItemId']} hidden><Input /></Form.Item>
                      <div className="proof-sample-name">
                        <strong>{item?.itemName ?? `パタン${field.name + 1}`}</strong>
                        <span>予定数量: {item?.plannedQuantity ?? '-'}</span>
                      </div>
                      <Form.Item label="生産数" name={[field.name, 'producedQuantity']}><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
                      <Form.Item label="廃棄数" name={[field.name, 'discardedQuantity']}><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
                      <Form.Item label="生産日" name={[field.name, 'producedAt']}><Input type="date" /></Form.Item>
                      <Form.Item label="備考" name={[field.name, 'remark']}><Input /></Form.Item>
                    </div>
                  );
                })}
              </div>
            )}
          </Form.List>
        </Form>
      </Card>
      <Card
        className="qf-card"
        title="支給資材"
        extra={<Button type="primary" icon={<SaveOutlined />} disabled={!canEditFactory} onClick={() => void saveSuppliedMaterials()}>保存支給資材</Button>}
      >
        <Form form={suppliedMaterialForm} layout="vertical" disabled={!canEditFactory}>
          <Form.List name="items">
            {(fields, { add, remove }) => (
              <div className="proof-card-stack">
                {fields.map((field, index) => (
                  <div className="proof-production-row" key={field.key}>
                    <Form.Item name={[field.name, 'suppliedMaterialId']} hidden><Input /></Form.Item>
                    <Form.Item name={[field.name, 'sortOrder']} hidden initialValue={(index + 1) * 10}><InputNumber /></Form.Item>
                    <Form.Item label="部材名" name={[field.name, 'materialName']} rules={[{ required: true, message: '部材名を入力してください' }]}>
                      <Input placeholder="例: 台紙、取説、OPP" />
                    </Form.Item>
                    <Form.Item label="発注対象" name={[field.name, 'orderTarget']}>
                      <Input placeholder="例: 資料、城北商会" />
                    </Form.Item>
                    <Form.Item label="使用数量" name={[field.name, 'quantity']}>
                      <InputNumber min={0} style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item label="詳細" name={[field.name, 'detailText']}>
                      <Input.TextArea rows={2} placeholder="仕様、希望仕入内容、注意点" />
                    </Form.Item>
                    <Form.Item label="確認" name={[field.name, 'checked']} valuePropName="checked">
                      <Checkbox>運営側の仕入確認が必要</Checkbox>
                    </Form.Item>
                    <Button danger icon={<DeleteOutlined />} disabled={!canEditFactory} onClick={() => remove(field.name)}>削除</Button>
                  </div>
                ))}
                <Button icon={<PlusOutlined />} disabled={!canEditFactory} onClick={() => add({ checked: true, sortOrder: (fields.length + 1) * 10 })}>
                  追加支給資材
                </Button>
              </div>
            )}
          </Form.List>
        </Form>
      </Card>
      <Card className="qf-card" title="発送登録">
        <Form form={shipmentForm} layout="vertical" disabled={!canEditFactory} onFinish={() => void createShipment()}>
          <div className="proof-shipment-form">
            <Form.Item label="送付先種別" name="destinationType" initialValue="SALES">
              <Select
                options={[{ value: 'SALES', label: '営業' }, { value: 'CUSTOMER', label: '顧客' }]}
                onChange={(value: ShipmentDestinationType) => {
                  shipmentForm.setFieldsValue({
                    recipientName: shipmentRecipientDefaults[value],
                    shippedDate: shipmentForm.getFieldValue('shippedDate') || dayjs().format('YYYY-MM-DD')
                  });
                }}
              />
            </Form.Item>
            <Form.Item label="受取方" name="recipientName" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
            <Form.Item label="パタンごと発送数量" name="quantity" rules={[{ required: true }]}>
              <InputNumber min={1} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="発送日" name="shippedDate"><Input type="date" /></Form.Item>
            <Form.Item label="送り状番号" name="trackingNo"><Input /></Form.Item>
            <Form.Item label="配送会社" name="deliveryCompany"><Input /></Form.Item>
            <Form.Item label="備考" name="remark"><Input /></Form.Item>
          </div>
          <div className="proof-card-stack">
            {productionSampleItems.map((item, index) => (
              <div className="proof-production-row" key={item.sampleItemId}>
                <div>
                  <strong>{item.itemName ?? `パタン${index + 1}`}</strong>
                  <div className="muted">予定数量: {item.plannedQuantity ?? '-'}</div>
                  <div className="muted">生産数量: {item.productionResult?.producedQuantity ?? item.plannedQuantity ?? '-'}</div>
                </div>
                <div className="muted">今回の発送に含める</div>
              </div>
            ))}
            {noSampleItems.map((item) => (
              <Alert
                key={item.sampleItemId}
                type="info"
                showIcon
                title={item.status === CARRIED_OVER_LOCKED ? `${item.itemName} は前回パタン（ロック済み）` : `${item.itemName} はサンプル提出不要`}
                description={item.status === CARRIED_OVER_LOCKED ? '参照用のため、今回の工場生産・発送対象には含めません。' : (item.customerRequirement || '校正依頼書の変更点を確認してください。')}
              />
            ))}
            <Button htmlType="submit" type="primary" disabled={!canEditFactory}>登録発送</Button>
          </div>
        </Form>
      </Card>
      <Card className="qf-card" title="発送記録">
        <Table
          rowKey="shipmentId"
          size="small"
          dataSource={proof?.sampleShipments ?? []}
          pagination={false}
          columns={[
            { title: 'パタン', dataIndex: 'itemName' },
            { title: '送付先', dataIndex: 'destinationType', render: (value: string) => value === 'CUSTOMER' ? '顧客' : '営業' },
            { title: '受取方', dataIndex: 'recipientName' },
            { title: '数量', dataIndex: 'quantity' },
            { title: '発送日', dataIndex: 'shippedDate' },
            { title: '送り状番号', dataIndex: 'trackingNo', render: (value?: string) => value ?? '-' },
            { title: '配送会社', dataIndex: 'deliveryCompany', render: (value?: string) => value ?? '-' }
          ]}
        />
      </Card>
    </div>
  );
}

function proofRequestFieldValue(field: ProofRequestFormField) {
  return field.fileName || field.valueText || '—';
}

function proofFieldFiles(field: ProofRequestFormField, files: BusinessFile[]) {
  return files.filter((file) => file.fileType === `proof_field_${field.fieldKey}`);
}

function ProofRequestReadOnlySheet({
  proof,
  requestForm,
  files
}: {
  proof?: ProofDetail;
  requestForm?: ProofRequestForm;
  files: BusinessFile[];
}) {
  const main = proof?.main;
  if (!main || !requestForm) {
    return <Empty description="校正依頼書データがありません" />;
  }
  return (
    <div className="proof-request-sheet">
      <div className="proof-request-sheet-head">
        <div>
          <span>校正依頼書</span>
          <h2>{requestForm.templateName ?? '校正依頼書'}</h2>
          <p>{main.proofNo} / 第{main.roundNo}回校正</p>
        </div>
        <StatusTag status={main.status} />
      </div>
      <div className="proof-request-meta-grid">
        <ProofReadOnlyField label="案件番号" value={main.caseNo} />
        <ProofReadOnlyField label="顧客" value={main.customerName} />
        <ProofReadOnlyField label="商品名" value={main.productName} />
        <ProofReadOnlyField label="希望納期" value={main.plannedDeliveryDate} />
        <ProofReadOnlyField label="予定数量" value={main.plannedQuantity} />
        <ProofReadOnlyField label="制版担当" value={main.assigneeName ?? proof?.handoff.assigneeName} />
        <ProofReadOnlyField label="工場共有" value={proof?.handoff.factoryShareStatus} />
      </div>
      <div className="proof-request-section">
        <h3>校正条件</h3>
        {requestForm.fields.length ? (
          <div className="proof-request-form-grid">
            {requestForm.fields.map((field) => {
              const filesForField = proofFieldFiles(field, files);
              return (
                <div className={field.valueType === 'textarea' || field.valueType === 'file' ? 'proof-request-field proof-request-field-multiline proof-request-form-wide' : 'proof-request-field'} key={field.fieldKey}>
                  <span>{field.fieldLabel}</span>
                  <strong>{proofRequestFieldValue(field)}</strong>
                  {filesForField.length ? <FilePreviewGallery files={filesForField} emptyText="添付資料がありません" /> : null}
                </div>
              );
            })}
          </div>
        ) : (
          <Empty description="この校正依頼書には項目がありません" />
        )}
      </div>
    </div>
  );
}

function ProofReadOnlyField({ label, value }: { label: string; value?: string | number }) {
  return (
    <div className="proof-request-field">
      <span>{label}</span>
      <strong>{value === undefined || value === null || value === '' ? '—' : value}</strong>
    </div>
  );
}

function StyleMaterialCard({ item }: { item: ProofSampleItem }) {
  const statusLabel =
    item.status === CARRIED_OVER_LOCKED
      ? '前回パタン（ロック済み）'
      : item.status === SAMPLE_NOT_REQUIRED
        ? 'サンプル提出不要'
        : `予定数量: ${item.plannedQuantity ?? '-'}`;
  return (
    <div className="proof-sample-demand-card">
      <div className="proof-sample-demand-fields">
        <strong>{item.itemName}</strong>
        <span>{statusLabel}</span>
        {item.customerRequirement ? <p>{item.customerRequirement}</p> : null}
      </div>
      <div className="proof-sample-demand-assets">
        <strong>顧客原稿資料</strong>
        <FilePreviewGallery files={customerSampleFiles(item)} emptyText="未アップロード顧客原稿資料" />
        <strong>制版デザイン資料</strong>
        <FilePreviewGallery files={prepressDesignFiles(item)} emptyText="未アップロード制版デザイン資料" />
      </div>
    </div>
  );
}
