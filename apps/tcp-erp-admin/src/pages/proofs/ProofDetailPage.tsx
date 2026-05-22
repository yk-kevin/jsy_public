import { CopyOutlined, FileOutlined, RollbackOutlined, SaveOutlined, UploadOutlined } from '@ant-design/icons';
import type { BusinessFile, ProofDetail, ProofRequestForm, ProofRequestFormField, ProofRequestTemplateSummary, ProofSampleItem } from '@tcp/api-client';
import type { FormInstance } from 'antd';
import { Alert, Button, Card, Collapse, Empty, Form, Image, Input, InputNumber, Modal, Select, Space, Upload, message } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FilePreviewGallery as SharedFilePreviewGallery } from '../../components/FilePreviewGallery';
import { PageHeader } from '../../components/PageHeader';
import { StatusTag } from '../../components/StatusTag';
import { platformClient } from '../../services/platformClient';
import { PermissionButton, currentUser, hasRole } from '../../auth/permissions';
import { useDropdownOptions } from '../../hooks/useDropdownOptions';
import { AdminProofViewSwitcher } from './AdminProofViewSwitcher';

function formValues(requestForm?: ProofRequestForm) {
  const values: Record<string, string | number | undefined> = {};
  for (const field of requestForm?.fields ?? []) {
    values[field.fieldKey] = field.valueText;
    values[`${field.fieldKey}__fileId`] = field.fileId;
  }
  return values;
}

function fileExtension(file: { fileName?: string; fileUrl?: string }) {
  const source = file.fileName || file.fileUrl || '';
  return source.split('?')[0].split('.').pop()?.toLowerCase() ?? '';
}

function isPreviewImage(file: { fileName?: string; fileUrl?: string }) {
  return ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(fileExtension(file));
}

function isPreviewPdf(file: { fileName?: string; fileUrl?: string }) {
  return fileExtension(file) === 'pdf';
}

function customerSampleFiles(item?: ProofSampleItem) {
  return (item?.files ?? []).filter((file) => ['customer_sample', 'customer_original', 'sample_jpg'].includes(file.fileType));
}

function isClosedProofStatus(status?: string) {
  return ['REPROOF_REQUIRED', 'PROOF_APPROVED', 'COMPLETED', '済み完結'].includes(status ?? '');
}

function isSalesEditableStatus(status?: string) {
  return !status || status === 'PROOF_REQUEST_CREATED';
}

type PreviewFile = {
  id: number;
  fileType?: string;
  fileName: string;
  fileUrl?: string;
  remark?: string;
  uploadedAt?: string;
};

type ProofRound = NonNullable<ProofDetail['rounds']>[number];

function proofRoundLabel(roundNo: number) {
  const labels = ['', '第一版', '第二版', '第三版', '第四版', '第五版'];
  return labels[roundNo] ?? `第${roundNo}版`;
}

function proofRoundStatusLabel(status?: string) {
  const labels: Record<string, string> = {
    PROOF_REQUEST_CREATED: '校正依頼準備中',
    REQUESTED: '校正依頼済み',
    PLATEMAKING_IN_PROGRESS: '制版処理中',
    PROOF_SAMPLE_IN_PROGRESS: 'サンプル製作中',
    PROOF_SAMPLE_RECEIVING: '顧客フィードバック待ち',
    REPROOF_REQUIRED: '再校正',
    PROOF_APPROVED: '校了',
    WAITING_PLATE_RELEASE: '下版待ち',
    COMPLETED: '完了'
  };
  return status ? labels[status] ?? status : '';
}

function samplePatternName(index: number) {
  let cursor = index + 1;
  let label = '';
  while (cursor > 0) {
    cursor -= 1;
    label = String.fromCharCode(65 + (cursor % 26)) + label;
    cursor = Math.floor(cursor / 26);
  }
  return `パタン${label}`;
}

const sampleRequirementOptions = [
  { value: 'PLANNED', label: 'サンプル提出あり' },
  { value: 'SAMPLE_NOT_REQUIRED', label: 'サンプル提出不要' }
];
const CARRIED_OVER_LOCKED = 'CARRIED_OVER_LOCKED';

function isCarriedOverLocked(item?: Partial<ProofSampleItem>) {
  return item?.status === CARRIED_OVER_LOCKED;
}

function editableSampleItems(items?: ProofSampleItem[]) {
  return (items ?? []).filter((item) => !isCarriedOverLocked(item));
}

function sampleItemsToFormRows(items?: ProofSampleItem[]) {
  return editableSampleItems(items).map((item) => ({
    sampleItemId: item.sampleItemId,
    sourceSampleItemId: item.sourceSampleItemId,
    revisionSourceSampleItemId: item.revisionSourceSampleItemId,
    itemName: item.itemName,
    customerRequirement: item.customerRequirement,
    customerFileId: item.customerFileId,
    plannedQuantity: item.plannedQuantity,
    status: item.status,
    sortOrder: item.sortOrder
  }));
}

function sampleItemPayloads(items: Partial<ProofSampleItem>[]) {
  return items.map((item, index) => ({
    sampleItemId: item.sampleItemId,
    revisionSourceSampleItemId: item.revisionSourceSampleItemId,
    itemName: item.itemName || samplePatternName(index),
    customerRequirement: item.customerRequirement,
    customerFileId: item.customerFileId,
    plannedQuantity: item.plannedQuantity,
    status: item.status || 'PLANNED',
    sortOrder: item.sortOrder ?? (index + 1) * 10
  }));
}

function sampleRequirementLabel(status?: string) {
  return sampleRequirementOptions.find((option) => option.value === status)?.label ?? status ?? '—';
}

export function ProofDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [proof, setProof] = useState<ProofDetail>();
  const [files, setFiles] = useState<BusinessFile[]>([]);
  const [templates, setTemplates] = useState<ProofRequestTemplateSummary[]>([]);
  const [handoffLink, setHandoffLink] = useState<{ title: string; url: string; description: string }>();
  const [selectedRevisionSourceId, setSelectedRevisionSourceId] = useState<number>();
  const [requestForm, setRequestForm] = useState<ProofRequestForm>();
  const [savingForm, setSavingForm] = useState(false);
  const [form] = Form.useForm();
  const [sampleForm] = Form.useForm();

  async function loadProof() {
    if (!id) {
      throw new Error('校正依頼番号が指定されていません。');
    }
    const loaded = await platformClient.getProof(id);
    const [proofFiles, templateRows, loadedFormResult] = await Promise.all([
      platformClient.listBusinessFiles('proof', String(loaded.main.proofRequestId)),
      platformClient.listProofRequestTemplates(loaded.main.productCategory),
      platformClient.getProofRequestForm(id).catch(() => undefined)
    ]);
    setProof(loaded);
    setFiles(Array.isArray(proofFiles) ? proofFiles : []);
    setTemplates(Array.isArray(templateRows) ? templateRows : []);
    setRequestForm(loadedFormResult);
    form.setFieldsValue(formValues(loadedFormResult));
    sampleForm.setFieldsValue({
      items: sampleItemsToFormRows(loaded.sampleItems)
    });
  }

  useEffect(() => {
    void loadProof().catch((caught) => message.error(caught instanceof Error ? caught.message : '校正依頼の取得に失敗しました'));
  }, [id]);

  const main = proof?.main;
  const latestRound = Math.max(...(proof?.rounds ?? []).map((round) => round.roundNo), main?.roundNo ?? 1);
  const readonly = !main || main.roundNo < latestRound || isClosedProofStatus(main.status);
  const user = currentUser();
  const isAdmin = hasRole(user, ['ADMIN']);
  const canEditSales = hasRole(user, ['ADMIN', 'SALES', 'SALES_MANAGER']) && !readonly && isSalesEditableStatus(main?.status);
  const canEditRequestForm = canEditSales;
  const allSampleItems = proof?.sampleItems ?? [];
  const lockedCarryoverPatterns = allSampleItems.filter(isCarriedOverLocked);
  const currentRoundPatterns = editableSampleItems(allSampleItems);
  const hasCurrentRoundPattern = currentRoundPatterns.length > 0;
  const canSendPrepress =
    hasRole(user, ['ADMIN', 'SALES', 'SALES_MANAGER']) &&
    !readonly &&
    isSalesEditableStatus(main?.status) &&
    ((main?.roundNo ?? 1) <= 1 || hasCurrentRoundPattern);
  const canReturnToSales =
    hasRole(user, ['ADMIN', 'SALES', 'SALES_MANAGER']) && !readonly && main?.status === 'PLATEMAKING_IN_PROGRESS';
  const rounds = [...(proof?.rounds ?? [])].sort((left, right) => left.roundNo - right.roundNo);
  const revisionSourceOptions = lockedCarryoverPatterns.map((item) => ({
    value: item.sourceSampleItemId ?? item.sampleItemId,
    label: `${item.itemName} / 前回パタン`
  }));

  function internalProofLink(suffix: 'prepress') {
    const proofNo = encodeURIComponent(proof?.main.proofNo ?? id ?? '');
    return `${window.location.origin}/proofs/${proofNo}/${suffix}`;
  }

  function showInternalLink(title: string, suffix: 'prepress', description: string) {
    setHandoffLink({
      title,
      url: internalProofLink(suffix),
      description
    });
  }

  async function copyHandoffLink() {
    if (!handoffLink) return;
    await navigator.clipboard?.writeText(handoffLink.url);
    message.success('リンクをコピーしました');
  }

  async function uploadSampleCustomerFile(file: File, item: ProofSampleItem | undefined, rowIndex: number) {
    if (!id || !main || !canEditSales || isCarriedOverLocked(item)) {
      message.warning('顧客原稿資料をアップロードできる状態ではありません');
      return false;
    }
    try {
      let uploadTarget = item;
      let currentItems = (sampleForm.getFieldValue('items') ?? []) as Partial<ProofSampleItem>[];
      if (!uploadTarget?.sampleItemId) {
        const saved = await platformClient.saveProofSampleItems(id, { items: sampleItemPayloads(currentItems) });
        setProof(saved);
        sampleForm.setFieldsValue({ items: sampleItemsToFormRows(saved.sampleItems) });
        uploadTarget = editableSampleItems(saved.sampleItems)[rowIndex];
        currentItems = sampleItemsToFormRows(saved.sampleItems);
      }
      if (!uploadTarget?.sampleItemId) {
        throw new Error('校正パタンの保存に失敗しました');
      }
      const uploaded = await platformClient.uploadBusinessFile(file, {
        bizType: 'proof-sample-item',
        bizId: String(uploadTarget.sampleItemId),
        caseId: main.caseId,
        fileType: 'customer_sample',
        remark: `顧客原稿資料:${uploadTarget.itemName}`
      });
      const updated = await platformClient.saveProofSampleItems(id, {
        items: sampleItemPayloads(currentItems).map((row) => ({
          ...row,
          customerFileId: row.sampleItemId === uploadTarget.sampleItemId ? uploaded.id : row.customerFileId
        }))
      });
      setProof(updated);
      sampleForm.setFieldsValue({ items: sampleItemsToFormRows(updated.sampleItems) });
      message.success(`${file.name} を保存しました`);
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '顧客原稿資料のアップロードに失敗しました');
    }
    return false;
  }

  async function switchTemplate(templateId: number) {
    if (!id) return;
    const next = await platformClient.getProofRequestForm(id, templateId);
    setRequestForm(next);
    form.setFieldsValue(formValues(next));
  }

  async function uploadFormFile(file: File, field: ProofRequestFormField) {
    if (!main || !canEditRequestForm) {
      return false;
    }
    const uploaded = await platformClient.uploadBusinessFile(file, {
      bizType: 'proof',
      bizId: String(main.proofRequestId),
      caseId: main.caseId,
      fileType: `proof_field_${field.fieldKey}`,
      remark: `校正依頼書項目:${proofRequestFieldLabel(field)}`
    });
    setFiles((current) => [uploaded, ...current]);
    form.setFieldsValue({ [field.fieldKey]: uploaded.fileName, [`${field.fieldKey}__fileId`]: uploaded.id });
    message.success(`${file.name} を保存しました`);
    return false;
  }

  async function saveRequestForm() {
    if (!id || !requestForm) {
      return;
    }
    setSavingForm(true);
    try {
      const values = await form.validateFields();
      const saved = await platformClient.saveProofRequestForm(id, {
        templateId: requestForm.templateId,
        fields: (requestForm.fields ?? []).map((field) => ({
          fieldKey: field.fieldKey,
          valueText: values[field.fieldKey] === undefined || values[field.fieldKey] === null ? undefined : String(values[field.fieldKey]),
          fileId: values[`${field.fieldKey}__fileId`]
        }))
      });
      const reloaded = await platformClient.getProof(id);
      setProof(reloaded);
      setRequestForm(saved);
      form.setFieldsValue(formValues(saved));
      message.success('校正依頼書を保存しました');
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '校正依頼書の保存に失敗しました');
    } finally {
      setSavingForm(false);
    }
  }

  async function sendToPrepress() {
    if (!main || !canSendPrepress) return;
    try {
      const updated = await platformClient.sendProofToPrepress(main.proofRequestId);
      setProof(updated);
      showInternalLink(
        '制版へ送信しました',
        'prepress',
        'この内部リンクを制版担当へ送ってください。制版担当は自分のアカウントでログイン後、この校正輪次の制版処理ページに直接移動します。'
      );
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '制版への送信に失敗しました');
    }
  }

  function returnToSalesPreparation() {
    if (!main || !canReturnToSales) return;
    Modal.confirm({
      title: '校正依頼を営業準備中へ戻す',
      content: '差し戻し後は営業が依頼書を再編集して、再度制版へ送信できます。制版担当にはこの依頼が表示されなくなります。',
      okText: '差し戻す',
      cancelText: 'キャンセル',
      onOk: async () => {
        const updated = await platformClient.returnProofToSales(main.proofRequestId);
        setProof(updated);
        message.success('校正依頼を営業準備中へ戻しました');
      }
    });
  }

  async function saveSampleItems() {
    if (!id || !canEditSales) return;
    const values = await sampleForm.validateFields();
    const updated = await platformClient.saveProofSampleItems(id, {
      items: sampleItemPayloads(values.items ?? [])
    });
    setProof(updated);
    sampleForm.setFieldsValue({ items: sampleItemsToFormRows(updated.sampleItems) });
    message.success('校正パタン予定を保存しました');
  }

  return (
    <div className="page">
      <PageHeader
        title="校正依頼書"
        breadcrumb={['校正管理', id ?? '—', '校正依頼書']}
        actions={
          <Space wrap>
            {isAdmin ? <AdminProofViewSwitcher proofNo={main?.proofNo ?? id} current="detail" status={main?.status} factoryShareStatus={proof?.handoff?.factoryShareStatus} /> : null}
            <PermissionButton permission="sendProofPrepress" disabled={!canSendPrepress} onClick={() => void sendToPrepress()}>
              制版へ送信
            </PermissionButton>
            <PermissionButton
              permission="returnProofSales"
              icon={<RollbackOutlined />}
              disabled={!canReturnToSales}
              onClick={() => returnToSalesPreparation()}
            >
              校正依頼準備中へ戻す
            </PermissionButton>
          </Space>
        }
      />
      <Card
        className="qf-card"
        title="校正依頼書"
        extra={
          <Space>
            <Select
              value={requestForm?.templateId}
              style={{ minWidth: 260 }}
              options={templates.map((template) => ({ value: template.templateId, label: template.templateName }))}
              onChange={(value) => void switchTemplate(value)}
              disabled={!canEditSales}
            />
            <Button type="primary" icon={<SaveOutlined />} loading={savingForm} disabled={!canEditRequestForm || !requestForm} onClick={() => void saveRequestForm()}>
              依頼書を保存
            </Button>
          </Space>
        }
      >
        <ProofRoundSwitcher
          rounds={rounds}
          currentProofNo={main?.proofNo ?? id}
          currentRound={main}
          onSelect={(proofNo) => navigate(`/proofs/${proofNo}`)}
        />
        {main ? (
          <ProofRequestTemplateView
            main={main}
            requestForm={requestForm}
            form={form}
            readonly={!canEditRequestForm}
            files={files}
            onUploadFieldFile={uploadFormFile}
          />
        ) : (
          <Empty description="校正依頼書データがありません" />
        )}
        <ProofRequestRevisionHistory revisions={proof?.requestFormRevisions ?? []} />
      </Card>
      {lockedCarryoverPatterns.length ? (
        <Card className="qf-card" title="前回までの校正パタン（ロック済み）">
          <div className="proof-sample-demand-list">
            {lockedCarryoverPatterns.map((item) => (
              <LockedProofPatternCard key={item.sampleItemId} item={item} />
            ))}
          </div>
        </Card>
      ) : null}
      <Card
        className="qf-card"
        title="今回の校正パタン（顧客原稿 / 依頼内容）"
        extra={<Button type="primary" icon={<SaveOutlined />} disabled={!canEditSales} onClick={() => void saveSampleItems()}>今回パタンを保存</Button>}
      >
        {main && main.roundNo > 1 && !hasCurrentRoundPattern ? (
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 16 }}
            title="今回追加する校正パタンがありません。"
            description="前回パタンは上のカードでロック済み表示です。変更点は今回パタンとして追加してください。"
          />
        ) : null}
        <Form form={sampleForm} layout="vertical" disabled={!canEditSales}>
          <Form.List name="items">
            {(fields, { add, remove }) => (
              <div className="proof-sample-demand-list">
                {fields.length ? null : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="今回の校正パタンはまだありません" />}
                {fields.map((field, index) => {
                  const row = sampleForm.getFieldValue(['items', field.name]) as Partial<ProofSampleItem> | undefined;
                  const savedItem = row?.sampleItemId ? currentRoundPatterns.find((item) => item.sampleItemId === row.sampleItemId) : undefined;
                  const revisionSourceName =
                    savedItem?.revisionSourceItemName ??
                    lockedCarryoverPatterns.find((item) => (item.sourceSampleItemId ?? item.sampleItemId) === row?.revisionSourceSampleItemId)?.itemName;
                  return (
                    <div className="proof-sample-demand-card" key={field.key}>
                      <div className="proof-sample-demand-fields">
                        <Form.Item name={[field.name, 'sampleItemId']} hidden><Input /></Form.Item>
                        <Form.Item name={[field.name, 'sourceSampleItemId']} hidden><Input /></Form.Item>
                        <Form.Item name={[field.name, 'revisionSourceSampleItemId']} hidden><Input /></Form.Item>
                        <Form.Item name={[field.name, 'customerFileId']} hidden><Input /></Form.Item>
                        <Form.Item name={[field.name, 'sortOrder']} hidden initialValue={(index + 1) * 10}><InputNumber /></Form.Item>
                        <Form.Item label="パタン名" name={[field.name, 'itemName']} rules={[{ required: true, message: 'パタン名を入力してください' }]}>
                          <Input placeholder="例: パタンA / B図案" />
                        </Form.Item>
                        {row?.revisionSourceSampleItemId ? (
                          <Alert type="info" showIcon title={`前回パタン参照: ${revisionSourceName ?? `#${row.revisionSourceSampleItemId}`}`} />
                        ) : null}
                        <Form.Item label="サンプル提出" name={[field.name, 'status']} initialValue="PLANNED">
                          <Select options={sampleRequirementOptions} />
                        </Form.Item>
                        <Form.Item label="予定数量" name={[field.name, 'plannedQuantity']}>
                          <InputNumber min={0} style={{ width: '100%' }} />
                        </Form.Item>
                        <Form.Item
                          label="顧客原稿要望 / サンプル不要時の変更点"
                          name={[field.name, 'customerRequirement']}
                          className="proof-sample-item-wide"
                        >
                          <Input.TextArea
                            rows={5}
                            placeholder="顧客支給 PNG の説明、パタン差異、希望確認点、サンプル提出不要時の変更箇所"
                          />
                        </Form.Item>
                      </div>
                      <div className="proof-sample-demand-assets">
                        <div className="proof-sample-demand-assets-head">
                          <strong>顧客原稿資料</strong>
                          <Upload
                            showUploadList={false}
                            accept=".png,.jpg,.jpeg,.pdf"
                            beforeUpload={(file) => {
                              void uploadSampleCustomerFile(file, savedItem, field.name);
                              return false;
                            }}
                            disabled={!canEditSales}
                          >
                            <Button size="small" icon={<UploadOutlined />} disabled={!canEditSales}>
                              アップロード PNG/PDF
                            </Button>
                          </Upload>
                        </div>
                        {!savedItem?.sampleItemId ? <Alert type="info" showIcon title="ファイル選択時に今回パタンを保存してからアップロードします。" /> : null}
                        <SharedFilePreviewGallery files={customerSampleFiles(savedItem)} emptyText="未アップロード顧客原稿資料" />
                        <Button danger disabled={!canEditSales} onClick={() => remove(field.name)}>削除パタン</Button>
                      </div>
                    </div>
                  );
                })}
                <Space wrap>
                  {revisionSourceOptions.length ? (
                    <Select
                      allowClear
                      placeholder="前回パタンを参照"
                      style={{ minWidth: 260 }}
                      value={selectedRevisionSourceId}
                      options={revisionSourceOptions}
                      onChange={setSelectedRevisionSourceId}
                      disabled={!canEditSales}
                    />
                  ) : null}
                  <Button disabled={!canEditSales} onClick={() => add({ itemName: samplePatternName(fields.length), status: 'PLANNED', sortOrder: (fields.length + 1) * 10 })}>
                    追加パタン
                  </Button>
                  <Button
                    disabled={!canEditSales || !revisionSourceOptions.length}
                    onClick={() => {
                      const sourceId = selectedRevisionSourceId ?? revisionSourceOptions[0]?.value;
                      const source = lockedCarryoverPatterns.find((item) => (item.sourceSampleItemId ?? item.sampleItemId) === sourceId);
                      add({
                        revisionSourceSampleItemId: sourceId,
                        itemName: source ? `${source.itemName} 修正版` : samplePatternName(fields.length),
                        customerRequirement: source ? `${source.itemName} からの変更点: ` : undefined,
                        status: 'PLANNED',
                        sortOrder: (fields.length + 1) * 10
                      });
                    }}
                  >
                    前回パタンを参照して追加
                  </Button>
                </Space>
              </div>
            )}
          </Form.List>
        </Form>
      </Card>
      <Modal
        open={Boolean(handoffLink)}
        title={handoffLink?.title}
        footer={[
          <Button key="close" onClick={() => setHandoffLink(undefined)}>閉じる</Button>,
          <Button key="copy" type="primary" icon={<CopyOutlined />} onClick={() => void copyHandoffLink()}>リンクをコピー</Button>
        ]}
        onCancel={() => setHandoffLink(undefined)}
      >
        <Alert type="success" showIcon title={handoffLink?.description} style={{ marginBottom: 16 }} />
        <Input readOnly value={handoffLink?.url} />
      </Modal>
    </div>
  );
}

function ProofRoundSwitcher({
  rounds,
  currentProofNo,
  currentRound,
  onSelect
}: {
  rounds: ProofRound[];
  currentProofNo?: string;
  currentRound?: ProofDetail['main'];
  onSelect: (proofNo: string) => void;
}) {
  if (!rounds.length) {
    return null;
  }
  const sourceRound = currentRound?.parentProofNo ? rounds.find((round) => round.proofNo === currentRound.parentProofNo) : undefined;
  return (
    <div className="proof-round-switcher">
      <div className="proof-round-tabs">
        {rounds.map((round) => {
          const active = round.proofNo === currentProofNo;
          return (
            <Button
              key={round.proofNo}
              type={active ? 'primary' : 'default'}
              onClick={() => !active && onSelect(round.proofNo)}
            >
              <span>{proofRoundLabel(round.roundNo)}</span>
              <span className="proof-round-status">{proofRoundStatusLabel(round.status)}</span>
            </Button>
          );
        })}
      </div>
      {currentRound?.parentProofNo ? (
        <div className="proof-round-note">
          {proofRoundLabel(currentRound.roundNo)}
          {' · 参照元 '}
          {sourceRound ? proofRoundLabel(sourceRound.roundNo) : currentRound.parentProofNo}
          {currentRound.reproofReasonTypes ? ` · 理由: ${currentRound.reproofReasonTypes}` : ''}
        </div>
      ) : null}
    </div>
  );
}

function LockedProofPatternCard({ item }: { item: ProofSampleItem }) {
  return (
    <div className="proof-sample-demand-card proof-sample-demand-card-readonly">
      <div className="proof-sample-demand-fields">
        <ProofField label="パタン名" value={item.itemName} />
        <ProofField label="状態" value="前回パタン（ロック済み）" />
        <ProofField label="サンプル提出" value={sampleRequirementLabel(item.status)} />
        <ProofField label="予定数量" value={item.plannedQuantity} />
        <ProofField
          label="顧客原稿要望 / 確認内容"
          value={item.customerRequirement}
          multiline
        />
      </div>
      <div className="proof-sample-demand-assets">
        <div className="proof-sample-demand-assets-head">
          <strong>顧客原稿資料</strong>
        </div>
        <SharedFilePreviewGallery files={customerSampleFiles(item)} emptyText="未アップロード顧客原稿資料" />
      </div>
    </div>
  );
}

function ProofRequestTemplateView({
  main,
  requestForm,
  form,
  readonly,
  files,
  onUploadFieldFile
}: {
  main: ProofDetail['main'];
  requestForm?: ProofRequestForm;
  form: FormInstance;
  readonly: boolean;
  files: BusinessFile[];
  onUploadFieldFile: (file: File, field: ProofRequestFormField) => Promise<boolean>;
}) {
  const requestFields = requestForm?.fields ?? [];
  return (
    <div className="proof-request-sheet">
      <div className="proof-request-sheet-head">
        <div>
          <span>校正依頼書</span>
          <h2>{requestForm?.templateName ?? '校正依頼書'}</h2>
          <p>{main.proofNo} / 第{main.roundNo}回校正</p>
        </div>
        <StatusTag status={main.status} />
      </div>

      <div className="proof-request-meta-grid">
        <ProofField label="案件番号" value={main.caseNo} />
        <ProofField label="顧客" value={main.customerName} />
        <ProofField label="商品名" value={main.productName} />
        <ProofField label="商品タイプ" value={main.productCategory ?? '—'} />
        <ProofField label="依頼書分類" value={requestForm?.productCategory ?? '汎用'} />
        <ProofField label="希望納期" value={main.plannedDeliveryDate} />
        <ProofField label="予定数量" value={main.plannedQuantity} />
        <ProofField label="制版担当" value={main.assigneeName} />
      </div>

      <div className="proof-request-section">
        <h3>校正条件</h3>
        {requestFields.length > 0 ? (
          <Form form={form} layout="vertical" disabled={readonly}>
            <div className="proof-request-form-grid">
              {requestFields.map((field) => (
                <DynamicProofField
                  key={field.fieldKey}
                  field={field}
                  files={files}
                  readonly={readonly}
                  onUploadFieldFile={onUploadFieldFile}
                />
              ))}
            </div>
          </Form>
        ) : (
          <Empty description="この校正依頼書テンプレートには項目がありません" />
        )}
      </div>
    </div>
  );
}

function ProofRequestRevisionHistory({ revisions = [] }: { revisions?: ProofDetail['requestFormRevisions'] }) {
  return (
    <div className="proof-request-revisions">
      <h3>修正履歴</h3>
      {revisions.length ? (
        <Collapse
          size="small"
          items={revisions.map((revision) => ({
            key: String(revision.revisionId),
            label: `${revision.editedAt ?? '-'} / ${revision.editorName ?? revision.editorRole ?? 'システム'} / ${revision.remark ?? '依頼書保存'}`,
            children: (
              <div className="proof-request-revision-json">
                <strong>保存後の項目スナップショット</strong>
                <pre>{revision.afterFieldsJson}</pre>
              </div>
            )
          }))}
        />
      ) : (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="まだ修正履歴がありません" />
      )}
    </div>
  );
}

function DynamicProofField({
  field,
  files,
  readonly,
  onUploadFieldFile
}: {
  field: ProofRequestFormField;
  files: BusinessFile[];
  readonly: boolean;
  onUploadFieldFile: (file: File, field: ProofRequestFormField) => Promise<boolean>;
}) {
  const { options } = useDropdownOptions(field.dropdownCategoryKey || 'common.status');
  const fieldFiles = files.filter((file) => file.fileType === `proof_field_${field.fieldKey}`);
  const label = proofRequestFieldLabel(field);
  const rules = field.required ? [{ required: true, message: `${label} を入力してください` }] : undefined;
  if (field.valueType === 'textarea') {
    return (
      <Form.Item label={label} name={field.fieldKey} rules={rules} className="proof-request-form-wide">
        <Input.TextArea rows={4} placeholder={field.placeholderText} />
      </Form.Item>
    );
  }
  if (field.valueType === 'select') {
    return (
      <Form.Item label={label} name={field.fieldKey} rules={rules}>
        <Select allowClear showSearch optionFilterProp="label" options={options} placeholder={field.placeholderText} />
      </Form.Item>
    );
  }
  if (field.valueType === 'date') {
    return (
      <Form.Item label={label} name={field.fieldKey} rules={rules}>
        <Input type="date" placeholder={field.placeholderText} />
      </Form.Item>
    );
  }
  if (field.valueType === 'number') {
    return (
      <Form.Item label={label} name={field.fieldKey} rules={rules}>
        <InputNumber style={{ width: '100%' }} placeholder={field.placeholderText} />
      </Form.Item>
    );
  }
  if (field.valueType === 'file') {
    return (
      <Form.Item label={label} required={field.required} className="proof-request-form-wide">
        <div className="proof-card-stack">
          <Form.Item name={field.fieldKey} noStyle rules={rules}>
            <Input readOnly placeholder={field.placeholderText || 'ファイル未選択'} />
          </Form.Item>
          <Form.Item name={`${field.fieldKey}__fileId`} hidden>
            <Input />
          </Form.Item>
          <Space wrap>
            <Upload showUploadList={false} beforeUpload={(file) => onUploadFieldFile(file, field)} disabled={readonly}>
              <Button icon={<UploadOutlined />} disabled={readonly}>アップロードファイル</Button>
            </Upload>
            {fieldFiles.map((file) => (
              <a key={file.id} href={file.fileUrl} target="_blank" rel="noreferrer">
                <FileOutlined /> {file.fileName}
              </a>
            ))}
          </Space>
        </div>
      </Form.Item>
    );
  }
  return (
    <Form.Item label={label} name={field.fieldKey} rules={rules}>
      <Input placeholder={field.placeholderText} />
    </Form.Item>
  );
}

function proofRequestFieldLabel(field: ProofRequestFormField) {
  if (field.fieldKey === 'sampleDesign') {
    return '顧客原稿添付';
  }
  return field.fieldLabel;
}

function ProofField({ label, value, multiline = false }: { label: string; value?: string | number; multiline?: boolean }) {
  return (
    <div className={multiline ? 'proof-request-field proof-request-field-multiline' : 'proof-request-field'}>
      <span>{label}</span>
      <strong>{value === undefined || value === null || value === '' ? '—' : value}</strong>
    </div>
  );
}

function FilePreviewGallery({ files, emptyText }: { files: PreviewFile[]; emptyText: string }) {
  if (!files.length) {
    return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyText} />;
  }
  return (
    <div className="proof-file-preview-grid">
      {files.map((file) => (
        <div className="proof-file-preview-card" key={file.id}>
          {file.fileUrl && isPreviewImage(file) ? (
            <Image src={file.fileUrl} alt={file.fileName} className="proof-file-preview-image" />
          ) : null}
          {file.fileUrl && isPreviewPdf(file) ? (
            <iframe className="proof-file-preview-pdf" title={file.fileName} src={file.fileUrl} />
          ) : null}
          {!isPreviewImage(file) && !isPreviewPdf(file) ? (
            <div className="proof-file-preview-generic">
              <FileOutlined />
            </div>
          ) : null}
          <div className="proof-file-preview-meta">
            {file.fileUrl ? (
              <a href={file.fileUrl} target="_blank" rel="noreferrer">{file.fileName}</a>
            ) : (
              <strong>{file.fileName}</strong>
            )}
            {file.remark ? <span>{file.remark}</span> : null}
            <span>{file.uploadedAt ?? file.fileType ?? '資料'}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
