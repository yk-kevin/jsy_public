import { FileOutlined, RollbackOutlined, SaveOutlined, UploadOutlined } from '@ant-design/icons';
import type { BusinessFile, PlatformFactory, ProofDetail, ProofRequestForm, ProofRequestFormField, ProofRequestTemplateSummary, ProofSampleItem } from '@tcp/api-client';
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

function prepressDesignFiles(item?: ProofSampleItem) {
  return (item?.files ?? []).filter((file) => file.fileType === 'prepress_design');
}

function isClosedProofStatus(status?: string) {
  return ['REPROOF_REQUIRED', 'PROOF_APPROVED', 'COMPLETED', '済み完結'].includes(status ?? '');
}

function isSalesEditableStatus(status?: string) {
  return !status || status === 'PROOF_REQUEST_CREATED';
}

function isPrepressEditableStatus(status?: string) {
  return status === 'PLATEMAKING_IN_PROGRESS';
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

export function ProofDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [proof, setProof] = useState<ProofDetail>();
  const [files, setFiles] = useState<BusinessFile[]>([]);
  const [caseFiles, setCaseFiles] = useState<BusinessFile[]>([]);
  const [templates, setTemplates] = useState<ProofRequestTemplateSummary[]>([]);
  const [factories, setFactories] = useState<PlatformFactory[]>([]);
  const [factoryShareOpen, setFactoryShareOpen] = useState(false);
  const [requestForm, setRequestForm] = useState<ProofRequestForm>();
  const [savingForm, setSavingForm] = useState(false);
  const [form] = Form.useForm();
  const [sampleForm] = Form.useForm();
  const [shareForm] = Form.useForm();
  const { options: factoryTypeOptions } = useDropdownOptions('factory.type');
  const factoriesSame = Form.useWatch('factoriesSame', shareForm);

  async function loadProof() {
    if (!id) {
      throw new Error('校正依頼番号が指定されていません。');
    }
    const loaded = await platformClient.getProof(id);
    const [proofFiles, originalFiles, templateRows, loadedFormResult, factoryRows] = await Promise.all([
      platformClient.listBusinessFiles('proof', String(loaded.main.proofRequestId)),
      platformClient.listBusinessFiles('case', String(loaded.main.caseId)),
      platformClient.listProofRequestTemplates(loaded.main.productCategory),
      platformClient.getProofRequestForm(id).catch(() => undefined),
      platformClient.listFactories()
    ]);
    setProof(loaded);
    setFiles(Array.isArray(proofFiles) ? proofFiles : []);
    setCaseFiles(Array.isArray(originalFiles) ? originalFiles : []);
    setTemplates(Array.isArray(templateRows) ? templateRows : []);
    setFactories(Array.isArray(factoryRows) ? factoryRows : []);
    setRequestForm(loadedFormResult);
    form.setFieldsValue(formValues(loadedFormResult));
    sampleForm.setFieldsValue({
      items: (loaded.sampleItems ?? []).map((item) => ({
        sampleItemId: item.sampleItemId,
        sourceSampleItemId: item.sourceSampleItemId,
        itemName: item.itemName,
        customerRequirement: item.customerRequirement,
        customerFileId: item.customerFileId,
        plannedQuantity: item.plannedQuantity,
        status: item.status,
        sortOrder: item.sortOrder
      }))
    });
  }

  useEffect(() => {
    void loadProof().catch((caught) => message.error(caught instanceof Error ? caught.message : '校正依頼の取得に失敗しました'));
  }, [id]);

  const main = proof?.main;
  const latestRound = Math.max(...(proof?.rounds ?? []).map((round) => round.roundNo), main?.roundNo ?? 1);
  const readonly = !main || main.roundNo < latestRound || isClosedProofStatus(main.status);
  const user = currentUser();
  const canEditSales = hasRole(user, ['ADMIN', 'SALES', 'SALES_MANAGER']) && !readonly && isSalesEditableStatus(main?.status);
  const canEditRequestForm =
    canEditSales || (hasRole(user, ['ADMIN', 'PREPRESS']) && !readonly && isPrepressEditableStatus(main?.status));
  const canUploadPrepressDesign = hasRole(user, ['ADMIN', 'PREPRESS']) && !readonly && isPrepressEditableStatus(main?.status);
  const hasCurrentRoundPattern = (proof?.sampleItems ?? []).some((item) => !isCarriedOverLocked(item));
  const canSendPrepress =
    hasRole(user, ['ADMIN', 'SALES', 'SALES_MANAGER']) &&
    !readonly &&
    isSalesEditableStatus(main?.status) &&
    ((main?.roundNo ?? 1) <= 1 || hasCurrentRoundPattern);
  const canReturnToSales =
    hasRole(user, ['ADMIN', 'SALES', 'SALES_MANAGER']) && !readonly && main?.status === 'PLATEMAKING_IN_PROGRESS';
  const canConfirmPrepressMaterials =
    hasRole(user, ['ADMIN', 'PREPRESS', 'SALES_MANAGER']) &&
    !readonly &&
    isPrepressEditableStatus(main?.status) &&
    !proof?.handoff.prepressMaterialChecked;
  const canShareFactory =
    hasRole(user, ['ADMIN', 'PREPRESS', 'SALES_MANAGER']) &&
    !readonly &&
    isPrepressEditableStatus(main?.status) &&
    proof?.handoff.prepressMaterialChecked === true &&
    proof?.handoff.factoryShareStatus !== '工場共有済み';
  const customerOriginalFiles = caseFiles.filter((file) => file.fileType === 'customer_original');
  const rounds = [...(proof?.rounds ?? [])].sort((left, right) => left.roundNo - right.roundNo);

  async function uploadProofFile(file: File, fileType: string) {
    if (!main) {
      return false;
    }
    const caseLevel = fileType === 'customer_original';
    const uploaded = await platformClient.uploadBusinessFile(file, {
      bizType: caseLevel ? 'case' : 'proof',
      bizId: caseLevel ? String(main.caseId) : String(main.proofRequestId),
      caseId: main.caseId,
      fileType
    });
    if (caseLevel) {
      setCaseFiles((current) => [uploaded, ...current]);
    } else {
      setFiles((current) => [uploaded, ...current]);
    }
    message.success(`${file.name} を保存しました`);
    return false;
  }

  async function uploadSampleCustomerFile(file: File, item?: ProofSampleItem) {
    if (!id || !main || !canEditSales || !item?.sampleItemId || isCarriedOverLocked(item)) {
      message.warning('パタンを保存してから顧客原稿資料をアップロードしてください');
      return false;
    }
    const uploaded = await platformClient.uploadBusinessFile(file, {
      bizType: 'proof-sample-item',
      bizId: String(item.sampleItemId),
      caseId: main.caseId,
      fileType: 'customer_sample',
      remark: `顧客原稿資料:${item.itemName}`
    });
    const currentItems = (sampleForm.getFieldValue('items') ?? []) as Partial<ProofSampleItem>[];
    const updated = await platformClient.saveProofSampleItems(id, {
      items: currentItems.map((row, index) => ({
        sampleItemId: row.sampleItemId,
        itemName: row.itemName || samplePatternName(index),
        customerRequirement: row.customerRequirement,
        customerFileId: row.sampleItemId === item.sampleItemId ? uploaded.id : row.customerFileId,
        plannedQuantity: row.plannedQuantity,
        status: row.status || 'PLANNED',
        sortOrder: row.sortOrder ?? (index + 1) * 10
      }))
    });
    setProof(updated);
    sampleForm.setFieldsValue({ items: updated.sampleItems });
    message.success(`${file.name} を保存しました`);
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
      remark: `校正依頼書項目:${field.fieldLabel}`
    });
    setFiles((current) => [uploaded, ...current]);
    form.setFieldsValue({ [field.fieldKey]: uploaded.fileName, [`${field.fieldKey}__fileId`]: uploaded.id });
    message.success(`${file.name} を保存しました`);
    return false;
  }

  async function uploadSamplePrepressFile(file: File, item: ProofSampleItem, remark?: string) {
    if (!id || !main || !canUploadPrepressDesign || isCarriedOverLocked(item)) {
      message.warning('制版資料をアップロードできる状態ではありません');
      return false;
    }
    await platformClient.uploadBusinessFile(file, {
      bizType: 'proof-sample-item',
      bizId: String(item.sampleItemId),
      caseId: main.caseId,
      fileType: 'prepress_design',
      remark: remark?.trim() || `制版デザイン資料:${item.itemName}`
    });
    const updated = await platformClient.getProof(id);
    setProof(updated);
    message.success(`${file.name} を保存しました`);
    return false;
  }

  function promptSamplePrepressUpload(file: File, item?: ProofSampleItem) {
    if (!item?.sampleItemId) {
      message.warning('パタンを保存してから制版資料をアップロードしてください');
      return false;
    }
    let remark = '';
    Modal.confirm({
      title: 'アップロード備考を入力',
      content: (
        <Input.TextArea
          rows={3}
          placeholder="例: パタンB 第二版制版AI / 色味調整版"
          onChange={(event) => {
            remark = event.target.value;
          }}
        />
      ),
      okText: 'アップロード',
      cancelText: 'キャンセル',
      onOk: () => uploadSamplePrepressFile(file, item, remark)
    });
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
      message.success('制版へ送信しました');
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

  function openFactoryShareModal() {
    if (!main || !canShareFactory) return;
    shareForm.setFieldsValue({
      sampleFactoryType: proof?.handoff.sampleFactoryType,
      sampleFactoryId: proof?.handoff.sampleFactoryId,
      factoriesSame: proof?.handoff.factoriesSame === false ? 'false' : 'true',
      productionFactoryType: proof?.handoff.productionFactoryType,
      productionFactoryId: proof?.handoff.productionFactoryId,
      factorySelectionNote: proof?.handoff.factorySelectionNote
    });
    setFactoryShareOpen(true);
  }

  async function shareToFactory() {
    if (!main || !canShareFactory) return;
    try {
      const values = await shareForm.validateFields();
      const updated = await platformClient.shareProofToFactory(main.proofRequestId, {
        ...values,
        factoriesSame: values.factoriesSame !== 'false'
      });
      setProof(updated);
      setFactoryShareOpen(false);
      message.success('工場へ共有しました');
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '工場共有に失敗しました');
    }
  }

  async function confirmPrepressMaterials() {
    if (!main || !canConfirmPrepressMaterials) return;
    try {
      const updated = await platformClient.confirmProofPrepressMaterials(main.proofRequestId);
      setProof(updated);
      message.success('顧客原稿リンク内の資料確認を記録しました');
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '資料確認の記録に失敗しました');
    }
  }

  async function saveSampleItems() {
    if (!id || !canEditSales) return;
    const values = await sampleForm.validateFields();
    const updated = await platformClient.saveProofSampleItems(id, {
      items: (values.items ?? []).map((item: Partial<ProofSampleItem>, index: number) => ({
        sampleItemId: item.sampleItemId,
        itemName: item.itemName || samplePatternName(index),
        customerRequirement: item.customerRequirement,
        customerFileId: item.customerFileId,
        plannedQuantity: item.plannedQuantity,
        status: item.status || 'PLANNED',
        sortOrder: item.sortOrder ?? (index + 1) * 10
      }))
    });
    setProof(updated);
    sampleForm.setFieldsValue({ items: updated.sampleItems });
    message.success('校正パタン予定を保存しました');
  }

  return (
    <div className="page">
      <PageHeader
        title="校正依頼書"
        breadcrumb={['校正管理', id ?? '—', '校正依頼書']}
        actions={
          <Space wrap>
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
            <PermissionButton permission="shareProofFactory" disabled={!canConfirmPrepressMaterials} onClick={() => void confirmPrepressMaterials()}>
              資料確認済みにする
            </PermissionButton>
            <PermissionButton permission="shareProofFactory" disabled={!canShareFactory} onClick={() => openFactoryShareModal()}>
              工場へ共有
            </PermissionButton>
            <Button disabled={!id} onClick={() => id && navigate(`/proofs/${id}/factory`)}>工場生産・発送</Button>
            <Button type="primary" disabled={!id} onClick={() => id && navigate(`/proofs/${id}/receiving`)}>サンプル受領・仕分け</Button>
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
            proof={proof}
            requestForm={requestForm}
            form={form}
            readonly={!canEditRequestForm}
            files={files}
            onUploadFieldFile={uploadFormFile}
          />
        ) : (
          <Empty description="校正依頼書データがありません" />
        )}
        {main?.status === 'PLATEMAKING_IN_PROGRESS' && !proof?.handoff.prepressMaterialChecked ? (
          <Alert
            type="warning"
            showIcon
            style={{ marginTop: 16 }}
            title="工場共有前に制版資料確認が必要です。"
            description="制版担当が顧客原稿リンク内の資料を確認してから、工場へ共有できます。"
          />
        ) : null}
        <ProofRequestRevisionHistory revisions={proof?.requestFormRevisions ?? []} />
      </Card>
      <Card
        className="qf-card"
        title="顧客原稿・校正パタン"
        extra={<Button type="primary" icon={<SaveOutlined />} disabled={!canEditSales} onClick={() => void saveSampleItems()}>パタン要望を保存</Button>}
      >
        {main && main.roundNo > 1 && !hasCurrentRoundPattern ? (
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 16 }}
            title="再校正では今回追加するパタンを1件以上登録してください。"
            description="前回から引き継いだパタンは参照用にロックされています。変更点は追加パタンの顧客原稿要望 / 変更点に記録します。"
          />
        ) : null}
        <Form form={sampleForm} layout="vertical" disabled={!canEditSales}>
          <Form.List name="items">
            {(fields, { add, remove }) => (
              <div className="proof-sample-demand-list">
                {fields.map((field, index) => {
                  const sampleItemId = sampleForm.getFieldValue(['items', field.name, 'sampleItemId']);
                  const item = proof?.sampleItems.find((row) => row.sampleItemId === sampleItemId) ?? proof?.sampleItems[field.name];
                  const carriedOverLocked = isCarriedOverLocked(item);
                  return (
                    <div className="proof-sample-demand-card" key={field.key}>
                      <div className="proof-sample-demand-fields">
                        <Form.Item name={[field.name, 'sampleItemId']} hidden><Input /></Form.Item>
                        <Form.Item name={[field.name, 'sourceSampleItemId']} hidden><Input /></Form.Item>
                        <Form.Item name={[field.name, 'customerFileId']} hidden><Input /></Form.Item>
                        <Form.Item name={[field.name, 'sortOrder']} hidden initialValue={(index + 1) * 10}><InputNumber /></Form.Item>
                        <Form.Item label="パタン名" name={[field.name, 'itemName']} rules={[{ required: true, message: 'パタン名を入力してください' }]}>
                          <Input disabled={Boolean(item?.sourceSampleItemId) || carriedOverLocked} placeholder="例: パタンA / B図案" />
                        </Form.Item>
                        {carriedOverLocked ? (
                          <Alert type="info" showIcon title="前回パタン（ロック済み）" description="このパタンは前回校正から参照用に引き継いでいます。今回の生産・発送・フィードバック対象には含めません。" />
                        ) : item?.sourceSampleItemId ? (
                          <Alert type="info" showIcon title="再校正のパタン名は元パタンから引き継ぐため変更できません。" />
                        ) : null}
                        <Form.Item label="サンプル提出" name={[field.name, 'status']} initialValue="PLANNED">
                          <Select options={sampleRequirementOptions} disabled={carriedOverLocked} />
                        </Form.Item>
                        <Form.Item label="予定数量" name={[field.name, 'plannedQuantity']}>
                          <InputNumber min={0} style={{ width: '100%' }} disabled={carriedOverLocked} />
                        </Form.Item>
                        <Form.Item
                          label="顧客原稿要望 / サンプル不要時の変更点"
                          name={[field.name, 'customerRequirement']}
                          className="proof-sample-item-wide"
                        >
                          <Input.TextArea
                            rows={5}
                            disabled={carriedOverLocked}
                            placeholder="顧客支給 PNG の説明、パタン差異、希望確認点、サンプル提出不要時の変更箇所"
                          />
                        </Form.Item>
                      </div>
                      <div className="proof-sample-demand-assets">
                        <div className="proof-sample-demand-assets-head">
                          <strong>顧客原稿資料</strong>
                          <Upload showUploadList={false} beforeUpload={(file) => uploadSampleCustomerFile(file, item)} disabled={!canEditSales || !item?.sampleItemId || carriedOverLocked}>
                            <Button size="small" icon={<UploadOutlined />} disabled={!canEditSales || !item?.sampleItemId || carriedOverLocked}>
                              アップロード PNG/PDF
                            </Button>
                          </Upload>
                        </div>
                        {!item?.sampleItemId ? <Alert type="info" showIcon title="新規パタンは保存後に添付ファイルをアップロードできます。" /> : null}
                        <SharedFilePreviewGallery files={customerSampleFiles(item)} emptyText="未アップロード顧客原稿資料" />
                        <div className="proof-sample-demand-assets-head proof-sample-prepress-assets-head">
                          <strong>制版デザイン資料</strong>
                          <Upload showUploadList={false} beforeUpload={(file) => promptSamplePrepressUpload(file, item)} disabled={!canUploadPrepressDesign || !item?.sampleItemId || carriedOverLocked}>
                            <Button size="small" icon={<UploadOutlined />} disabled={!canUploadPrepressDesign || !item?.sampleItemId || carriedOverLocked}>
                              アップロードデザイン資料
                            </Button>
                          </Upload>
                        </div>
                        <SharedFilePreviewGallery files={prepressDesignFiles(item)} emptyText="未アップロード制版デザイン資料" />
                        <Button danger disabled={!canEditSales || carriedOverLocked} onClick={() => remove(field.name)}>削除パタン</Button>
                      </div>
                    </div>
                  );
                })}
                <Button disabled={!canEditSales} onClick={() => add({ itemName: samplePatternName(fields.length), status: 'PLANNED', sortOrder: (fields.length + 1) * 10 })}>
                  追加パタン
                </Button>
              </div>
            )}
          </Form.List>
        </Form>
      </Card>
      <Card
        className="qf-card"
        title="案件顧客原稿資料"
        extra={
          <Upload showUploadList={false} beforeUpload={(file) => uploadProofFile(file, 'customer_original')} disabled={!canEditSales}>
            <Button icon={<UploadOutlined />} disabled={!canEditSales}>アップロード原稿資料</Button>
          </Upload>
        }
      >
        <SharedFilePreviewGallery files={customerOriginalFiles} emptyText="案件作成時に顧客原稿資料はまだアップロードされていません" />
      </Card>
      <Card className="qf-card" title="校正資料">
        <SharedFilePreviewGallery files={files} emptyText="この校正依頼に紐づく資料はまだありません" />
      </Card>
      <Modal
        open={factoryShareOpen}
        title="工場共有前の工場選択"
        okText="選択して工場へ共有"
        cancelText="キャンセル"
        onOk={() => void shareToFactory()}
        onCancel={() => setFactoryShareOpen(false)}
      >
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          title="サンプル生産と量産は原則として同一工場を選択します。"
          description="サンプル工場と量産工場が異なる場合は、同一工場をオフにして量産工場と理由を入力してください。"
        />
        <Form form={shareForm} layout="vertical" initialValues={{ factoriesSame: 'true' }}>
          <Form.Item label="サンプル工場種別" name="sampleFactoryType" rules={[{ required: true, message: '選択してくださいサンプル工場種別' }]}>
            <Select options={factoryTypeOptions} />
          </Form.Item>
          <Form.Item label="サンプル工場" name="sampleFactoryId" rules={[{ required: true, message: '選択してくださいサンプル工場' }]}>
            <Select
              showSearch
              optionFilterProp="label"
              options={factories.map((factory) => ({ value: factory.factoryId, label: `${factory.factoryName} / ${factory.factoryType}` }))}
            />
          </Form.Item>
          <Form.Item label="サンプル生産と量産は同一工場か" name="factoriesSame">
            <Select options={[{ value: 'true', label: '同一工場' }, { value: 'false', label: '別工場' }]} />
          </Form.Item>
          {factoriesSame === 'false' ? (
            <>
              <Form.Item label="量産工場種別" name="productionFactoryType" rules={[{ required: true, message: '選択してください量産工場種別' }]}>
                <Select options={factoryTypeOptions} />
              </Form.Item>
              <Form.Item label="量産工場" name="productionFactoryId" rules={[{ required: true, message: '選択してください量産工場' }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  options={factories.map((factory) => ({ value: factory.factoryId, label: `${factory.factoryName} / ${factory.factoryType}` }))}
                />
              </Form.Item>
              <Form.Item label="別工場理由 / リスク確認" name="factorySelectionNote" rules={[{ required: true, message: '別工場理由を入力してください' }]}>
                <Input.TextArea rows={3} />
              </Form.Item>
            </>
          ) : null}
        </Form>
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

function ProofRequestTemplateView({
  proof,
  requestForm,
  form,
  readonly,
  files,
  onUploadFieldFile
}: {
  proof?: ProofDetail;
  requestForm?: ProofRequestForm;
  form: FormInstance;
  readonly: boolean;
  files: BusinessFile[];
  onUploadFieldFile: (file: File, field: ProofRequestFormField) => Promise<boolean>;
}) {
  const main = proof?.main;
  if (!main) {
    return null;
  }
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
        <ProofField label="制版担当" value={main.assigneeName ?? proof?.handoff.assigneeName} />
        <ProofField label="工場共有" value={proof?.handoff.factoryShareStatus} />
        <ProofField
          label="制版資料確認"
          value={
            proof?.handoff.prepressMaterialChecked
              ? `確認済み${proof.handoff.prepressMaterialCheckedAt ? ` (${proof.handoff.prepressMaterialCheckedAt})` : ''}`
              : '未確認'
          }
        />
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
  const rules = field.required ? [{ required: true, message: `${field.fieldLabel} を入力してください` }] : undefined;
  if (field.valueType === 'textarea') {
    return (
      <Form.Item label={field.fieldLabel} name={field.fieldKey} rules={rules} className="proof-request-form-wide">
        <Input.TextArea rows={4} placeholder={field.placeholderText} />
      </Form.Item>
    );
  }
  if (field.valueType === 'select') {
    return (
      <Form.Item label={field.fieldLabel} name={field.fieldKey} rules={rules}>
        <Select allowClear showSearch optionFilterProp="label" options={options} placeholder={field.placeholderText} />
      </Form.Item>
    );
  }
  if (field.valueType === 'date') {
    return (
      <Form.Item label={field.fieldLabel} name={field.fieldKey} rules={rules}>
        <Input type="date" placeholder={field.placeholderText} />
      </Form.Item>
    );
  }
  if (field.valueType === 'number') {
    return (
      <Form.Item label={field.fieldLabel} name={field.fieldKey} rules={rules}>
        <InputNumber style={{ width: '100%' }} placeholder={field.placeholderText} />
      </Form.Item>
    );
  }
  if (field.valueType === 'file') {
    return (
      <Form.Item label={field.fieldLabel} required={field.required} className="proof-request-form-wide">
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
    <Form.Item label={field.fieldLabel} name={field.fieldKey} rules={rules}>
      <Input placeholder={field.placeholderText} />
    </Form.Item>
  );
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
