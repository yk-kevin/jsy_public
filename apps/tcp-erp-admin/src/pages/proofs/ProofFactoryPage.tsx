import { DownloadOutlined, DownOutlined, RollbackOutlined, UpOutlined } from '@ant-design/icons';
import type { BusinessFile, PlatformCustomer, PlatformUser, ProofDetail, ProofRequestForm, ProofRequestFormField, ProofSampleItem } from '@tcp/api-client';
import { Alert, Button, Card, Descriptions, Empty, Form, Input, InputNumber, Modal, Select, Space, Table, message } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FilePreviewGallery } from '../../components/FilePreviewGallery';
import { PageHeader } from '../../components/PageHeader';
import { StatusTag } from '../../components/StatusTag';
import { currentUser, hasRole } from '../../auth/permissions';
import { platformClient } from '../../services/platformClient';
import { AdminProofViewSwitcher } from './AdminProofViewSwitcher';

type ShipmentFormValues = {
  destinationType?: string;
  recipientName?: string;
  shippedDate?: string;
  trackingNo?: string;
  deliveryCompany?: string;
  remark?: string;
  items?: ShipmentFormItem[];
};

type ShipmentFormItem = {
  sampleItemId?: number;
  colorCandidateId?: number;
  quantity?: number;
};

type ShipmentDestinationType = 'SALES' | 'CUSTOMER';

type ShipmentRecipientDefaults = Record<ShipmentDestinationType, string>;

const defaultShipmentRecipients: ShipmentRecipientDefaults = {
  SALES: '',
  CUSTOMER: ''
};
const SAMPLE_NOT_REQUIRED = 'SAMPLE_NOT_REQUIRED';

function sampleRequiresProduction(item: ProofSampleItem) {
  return item.status !== SAMPLE_NOT_REQUIRED;
}

function customerSampleFiles(item?: ProofSampleItem) {
  return (item?.files ?? []).filter((file) => ['customer_sample', 'customer_original', 'sample_jpg'].includes(file.fileType));
}

function prepressDesignMaterialFiles(files: BusinessFile[]) {
  return files.filter((file) => file.fileType === 'prepress_design_material');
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

function shipmentUnits(items: ProofSampleItem[]) {
  return items.flatMap((item) =>
    (item.colorCandidates ?? [])
      .filter((color) => color.colorCandidateId !== undefined)
      .map((color) => ({
        key: `${item.sampleItemId}-${color.colorCandidateId}`,
        sampleItemId: item.sampleItemId,
        colorCandidateId: color.colorCandidateId!,
        itemName: item.itemName,
        colorName: color.colorName,
        plannedQuantity: color.plannedQuantity ?? 0
      }))
  );
}

export function ProofFactoryPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [proof, setProof] = useState<ProofDetail>();
  const [proofFiles, setProofFiles] = useState<BusinessFile[]>([]);
  const [requestForm, setRequestForm] = useState<ProofRequestForm>();
  const [shipmentForm] = Form.useForm();
  const [proofRequestSheetOpen, setProofRequestSheetOpen] = useState(true);
  const [designMaterialsOpen, setDesignMaterialsOpen] = useState(true);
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
    shipmentForm.setFieldsValue({
      destinationType: 'SALES',
      recipientName: shipmentDefaults.SALES,
      shippedDate: dayjs().format('YYYY-MM-DD'),
      items: shipmentUnits((loaded.sampleItems ?? []).filter(sampleRequiresProduction)).map((item) => ({
        sampleItemId: item.sampleItemId,
        colorCandidateId: item.colorCandidateId,
        quantity: item.plannedQuantity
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
    void loadProof().catch((caught) => message.error(caught instanceof Error ? caught.message : '工場校正サンプル制作情報の取得に失敗しました'));
  }, [id]);

  const main = proof?.main;
  const handoff = proof?.handoff;
  const latestRound = Math.max(...(proof?.rounds ?? []).map((round) => round.roundNo), main?.roundNo ?? 1);
  const readonly = !main || main.roundNo < latestRound || ['REPROOF_REQUIRED', 'PROOF_APPROVED', 'COMPLETED'].includes(main.status);
  const factoryWorking = main?.status === 'PROOF_SAMPLE_IN_PROGRESS';
  const user = currentUser();
  const isAdmin = hasRole(user, ['ADMIN']);
  const isFactoryUser = hasRole(user, ['FACTORY']) && !hasRole(user, ['ADMIN', 'SALES', 'SALES_MANAGER', 'PREPRESS']);
  const canEditFactory = hasRole(user, ['ADMIN', 'FACTORY']) && !readonly && factoryWorking && handoff?.factoryShareStatus === '工場共有済み';
  const productionSampleItems = (proof?.sampleItems ?? []).filter(sampleRequiresProduction);
  const shipmentUnitRows = shipmentUnits(productionSampleItems);
  const noSampleItems = (proof?.sampleItems ?? []).filter((item) => !sampleRequiresProduction(item));

  async function createShipment() {
    if (!id || !canEditFactory) return;
    const values = (await shipmentForm.validateFields()) as ShipmentFormValues;
    const items = (values.items ?? [])
      .filter((item) => item.sampleItemId && item.colorCandidateId && Number(item.quantity ?? 0) > 0)
      .map((item) => ({
        sampleItemId: item.sampleItemId!,
        colorCandidateId: item.colorCandidateId!,
        quantity: Number(item.quantity ?? 0)
      }));
    if (!items.length) {
      message.error('柄・色ごとの送付数量を1件以上入力してください');
      return;
    }
    const updated = await platformClient.createProofSampleShipmentBatch(id, {
      destinationType: values.destinationType ?? 'SALES',
      recipientName: values.recipientName,
      shippedDate: values.shippedDate,
      trackingNo: values.trackingNo,
      deliveryCompany: values.deliveryCompany,
      remark: values.remark,
      items
    });
    setProof(updated);
    shipmentForm.setFieldsValue({
      destinationType: values.destinationType ?? 'SALES',
      recipientName: values.recipientName,
      shippedDate: values.shippedDate,
      trackingNo: values.trackingNo,
      deliveryCompany: values.deliveryCompany,
      remark: values.remark,
      items: shipmentUnits((updated.sampleItems ?? []).filter(sampleRequiresProduction)).map((item) => ({
        sampleItemId: item.sampleItemId,
        colorCandidateId: item.colorCandidateId,
        quantity: item.plannedQuantity
      }))
    });
    message.success('柄・色別の送付記録を保存しました');
  }

  async function completeFactorySampleWork() {
    if (!id || !canEditFactory) return;
    try {
      const updated = await platformClient.completeProofFactorySampleWork(id);
      setProof(updated);
      message.success('今回分の校正サンプル制作を完了しました。営業側のサンプル受領・配布へ進みます。');
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '校正サンプル制作完了処理に失敗しました');
    }
  }

  function returnToPrepress() {
    if (!id || !canEditFactory) return;
    let reason = '';
    Modal.confirm({
      title: '制版へ差し戻し',
      content: (
        <Input.TextArea
          rows={4}
          placeholder="例: 白版位置がずれているため、柄Aの白版データ再作成をお願いします。"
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
        title="工場校正サンプル制作"
        breadcrumb={['校正管理', id ?? '—', '工場校正サンプル制作']}
        actions={
          <Space wrap>
            {isAdmin ? <AdminProofViewSwitcher proofNo={main?.proofNo ?? id} current="factory" status={main?.status} factoryShareStatus={handoff?.factoryShareStatus} /> : null}
            {!isAdmin ? <Button disabled={!id} onClick={() => id && navigate(`/proofs/${id}`)}>
              {isFactoryUser ? '閲覧校正デザイン資料' : '戻る校正依頼'}
            </Button> : null}
            {canEditFactory ? <Button icon={<RollbackOutlined />} onClick={() => returnToPrepress()}>制版へ戻す</Button> : null}
            {canEditFactory ? <Button type="primary" onClick={() => void completeFactorySampleWork()}>校正サンプル制作完了</Button> : null}
            {!canEditFactory && main?.status === 'PROOF_SAMPLE_RECEIVING' ? (
              <Button type="primary" disabled={!id} onClick={() => id && navigate(`/proofs/${id}/receiving`)}>サンプル受領/仕分け</Button>
            ) : null}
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
          <Descriptions.Item label="サンプル工場">{handoff?.sampleFactoryName ?? handoff?.sampleFactoryType ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="量産工場">{handoff?.productionFactoryName ?? handoff?.productionFactoryType ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="工場選択理由">{handoff?.factorySelectionNote ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="ステータス"><StatusTag status={main?.status ?? '未着手'} /></Descriptions.Item>
        </Descriptions>
      </Card>
      {!canEditFactory ? (
        <Alert
          type="info"
          showIcon
          title="この画面は現在閲覧モードです。"
          description="最新輪次ではない、工場共有前、または工場側の校正サンプル制作が完了した後は、送付記録を編集できません。"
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
        title="工場制作資料"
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
            <Alert
              type="info"
              showIcon
              title="工場制作対象は今回輪次のサンプル提出あり柄のみです。"
              description="サンプル提出不要柄は参考として表示し、今回の制作対象には含めません。"
            />
            <Card size="small" title="制版側ファイル">
              <FilePreviewGallery files={prepressDesignMaterialFiles(proofFiles)} emptyText="制版デザイン材料はまだ登録されていません" />
            </Card>
            {productionSampleItems.map((item) => (
              <StyleMaterialCard key={item.sampleItemId} item={item} />
            ))}
            {productionSampleItems.length ? null : <Empty description="今回の工場制作対象柄はありません" />}
            {noSampleItems.length ? (
              <>
                <h3>参考柄</h3>
                {noSampleItems.map((item) => (
                  <StyleMaterialCard key={item.sampleItemId} item={item} />
                ))}
              </>
            ) : null}
          </div>
        ) : null}
      </Card>
      <Card className="qf-card" title="校正サンプル送付登録">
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
            <Form.Item label="送付日" name="shippedDate"><Input type="date" /></Form.Item>
            <Form.Item label="送り状番号" name="trackingNo"><Input /></Form.Item>
            <Form.Item label="配送会社" name="deliveryCompany"><Input /></Form.Item>
            <Form.Item label="備考" name="remark"><Input /></Form.Item>
          </div>
          <div className="proof-card-stack">
            {productionSampleItems.length && !shipmentUnitRows.length ? (
              <Alert type="warning" showIcon title="送付対象の色候補がありません。先に校正依頼書で柄ごとの色候補を登録してください。" />
            ) : null}
            <Form.List name="items">
              {(fields) => (
                <>
                  {fields.map((field) => {
                    const row = shipmentUnitRows[field.name];
                    return (
                      <div className="proof-production-row" key={field.key}>
                        <div>
                          <strong>{row?.itemName ?? `柄${field.name + 1}`}</strong>
                          <div className="muted">色: {row?.colorName ?? '未設定'} / 予定数量: {row?.plannedQuantity ?? '-'}</div>
                        </div>
                        <Form.Item name={[field.name, 'sampleItemId']} hidden><Input /></Form.Item>
                        <Form.Item name={[field.name, 'colorCandidateId']} hidden><Input /></Form.Item>
                        <Form.Item label="今回送付数量" name={[field.name, 'quantity']} rules={[{ required: true, message: '数量を入力してください' }]}>
                          <InputNumber min={0} precision={0} style={{ width: 180 }} />
                        </Form.Item>
                      </div>
                    );
                  })}
                </>
              )}
            </Form.List>
            {noSampleItems.map((item) => (
              <Alert
                key={item.sampleItemId}
                type="info"
                showIcon
                title={`${item.itemName} はサンプル提出不要`}
                description={item.customerRequirement || '校正依頼書の変更点を確認してください。'}
              />
            ))}
            <Button htmlType="submit" type="primary" disabled={!canEditFactory || !shipmentUnitRows.length}>送付を登録</Button>
          </div>
        </Form>
      </Card>
      <Card className="qf-card" title="校正サンプル送付記録">
        <Table
          rowKey="shipmentId"
          size="small"
          dataSource={proof?.sampleShipments ?? []}
          pagination={false}
          columns={[
            { title: '柄', dataIndex: 'itemName' },
            { title: '色', dataIndex: 'colorName', render: (value?: string) => value ?? '-' },
            { title: '送付先', dataIndex: 'destinationType', render: (value: string) => value === 'CUSTOMER' ? '顧客' : '営業' },
            { title: '受取方', dataIndex: 'recipientName' },
            { title: '数量', dataIndex: 'quantity' },
            { title: '送付日', dataIndex: 'shippedDate' },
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
  const referenceFiles = customerSampleFiles(item);
  const statusLabel =
    item.status === SAMPLE_NOT_REQUIRED
        ? 'サンプル提出不要'
        : `予定数量: ${item.plannedQuantity ?? '-'}`;
  return (
    <div className={referenceFiles.length ? 'proof-sample-demand-card proof-factory-material-card' : 'proof-sample-demand-card proof-factory-material-card proof-factory-material-card-empty'}>
      <div className="proof-sample-demand-fields proof-factory-material-fields">
        <strong>{item.itemName}</strong>
        <span>{statusLabel}</span>
        {item.customerRequirement ? <p>{item.customerRequirement}</p> : null}
        {!referenceFiles.length ? <span className="proof-factory-no-assets">柄参考資料なし</span> : null}
      </div>
      {referenceFiles.length ? (
        <div className="proof-sample-demand-assets proof-factory-material-assets">
          <strong>柄参考資料</strong>
          <FilePreviewGallery files={referenceFiles} emptyText="柄別の参考資料はありません" />
        </div>
      ) : null}
    </div>
  );
}
