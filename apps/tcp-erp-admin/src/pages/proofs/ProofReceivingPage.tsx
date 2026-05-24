import { SaveOutlined } from '@ant-design/icons';
import type { ProofDetail, ProofSampleItem, ReproofResult } from '@tcp/api-client';
import { Alert, Button, Card, Form, Input, InputNumber, Radio, Select, Space, Statistic, Table, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/PageHeader';
import { StatusTag } from '../../components/StatusTag';
import { PermissionButton, currentUser, hasRole } from '../../auth/permissions';
import { useDropdownOptions } from '../../hooks/useDropdownOptions';
import { platformClient } from '../../services/platformClient';
import { AdminProofViewSwitcher } from './AdminProofViewSwitcher';

const movementLabels: Record<string, string> = {
  SALES_EFFECTIVE_RECEIVE: '営業受領有効サンプル',
  CUSTOMER_SEND: '顧客送付',
  SALES_KEEP: '営業保管サンプル',
  INTERNAL_DISTRIBUTION: '内部配布'
};
const distributionMovementTypes = new Set(['INTERNAL_DISTRIBUTION', 'CUSTOMER_SEND']);
const SAMPLE_NOT_REQUIRED = 'SAMPLE_NOT_REQUIRED';
const reproofReadyStatuses = new Set(['REPROOF_REQUIRED', '再校正必要', '再校正']);

function shipmentQuantity(proof: ProofDetail | undefined, sampleItemId: number, destinationType: string) {
  return (proof?.sampleShipments ?? [])
    .filter((shipment) => shipment.sampleItemId === sampleItemId && shipment.destinationType === destinationType)
    .reduce((sum, shipment) => sum + shipment.quantity, 0);
}

function movementQuantity(proof: ProofDetail | undefined, sampleItemId: number, movementType: string) {
  return (proof?.sampleStockMovements ?? [])
    .filter((movement) => movement.sampleItemId === sampleItemId && movement.movementType === movementType)
    .reduce((sum, movement) => sum + movement.quantity, 0);
}

function salesAvailableQuantity(proof: ProofDetail | undefined, sampleItemId: number) {
  const received = movementQuantity(proof, sampleItemId, 'SALES_EFFECTIVE_RECEIVE');
  const out =
    movementQuantity(proof, sampleItemId, 'CUSTOMER_SEND') +
    movementQuantity(proof, sampleItemId, 'INTERNAL_DISTRIBUTION') +
    movementQuantity(proof, sampleItemId, 'SALES_KEEP');
  return received - out;
}

function salesUnregisteredReceiveQuantity(proof: ProofDetail | undefined, sampleItemId: number) {
  const factoryToSales = shipmentQuantity(proof, sampleItemId, 'SALES');
  const received = movementQuantity(proof, sampleItemId, 'SALES_EFFECTIVE_RECEIVE');
  return Math.max(factoryToSales - received, 0);
}

type FeedbackInputItem = {
  sampleItemId?: number;
  decision?: string;
  reason?: string | string[];
  comment?: string;
  finalSelectedColorName?: string;
};

type EffectiveReceiveInputItem = {
  sampleItemId?: number;
  sourceShipmentId?: number;
  quantity?: number;
  movedDate?: string;
  operatorName?: string;
  remark?: string;
};

type DistributionInput = {
  movementType: string;
  destinationName?: string;
  quantity?: number;
  movedDate?: string;
  operatorName?: string;
  remark?: string;
};

function todayDateString() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function factoryToSalesShipmentsForItem(proof: ProofDetail, sampleItemId: number) {
  return proof.sampleShipments.filter((shipment) => shipment.sampleItemId === sampleItemId && shipment.destinationType === 'SALES');
}

function defaultEffectiveReceiveItems(proof: ProofDetail, operatorName?: string): EffectiveReceiveInputItem[] {
  const movedDate = todayDateString();
  return proof.sampleItems.filter(sampleRequiresProduction).map((item) => {
    const shipments = factoryToSalesShipmentsForItem(proof, item.sampleItemId);
    const unregisteredQuantity = salesUnregisteredReceiveQuantity(proof, item.sampleItemId);
    return {
      sampleItemId: item.sampleItemId,
      sourceShipmentId: shipments.length === 1 && unregisteredQuantity > 0 ? shipments[0].shipmentId : undefined,
      quantity: unregisteredQuantity,
      movedDate,
      operatorName
    };
  });
}

function hasSampleItem(item: FeedbackInputItem): item is FeedbackInputItem & { sampleItemId: number } {
  return Boolean(item.sampleItemId);
}

function normalizeFeedbackItems(items: FeedbackInputItem[]) {
  return items.filter(hasSampleItem).map((item) => ({
    sampleItemId: item.sampleItemId,
    decision: item.decision ?? 'OK',
    reason: Array.isArray(item.reason) ? item.reason.join(',') : item.reason,
    comment: item.comment
  }));
}

function sampleRequiresProduction(item: ProofSampleItem) {
  return item.status !== SAMPLE_NOT_REQUIRED;
}

function sampleRequirementStatus(status?: string) {
  return status === SAMPLE_NOT_REQUIRED ? SAMPLE_NOT_REQUIRED : 'PLANNED';
}

function requiresReproof(decision?: string) {
  return decision !== undefined && decision !== 'OK';
}

function isReproofReadyStatus(status?: string) {
  return Boolean(status && reproofReadyStatuses.has(status));
}

export function ProofReceivingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [proof, setProof] = useState<ProofDetail>();
  const [comment, setComment] = useState('');
  const [reproofResult, setReproofResult] = useState<ReproofResult>();
  const [feedbackTouched, setFeedbackTouched] = useState(false);
  const [receiveForm] = Form.useForm();
  const [distributionForm] = Form.useForm();
  const [feedbackForm] = Form.useForm();
  const { options: departmentOptions } = useDropdownOptions('sample.department');
  const distributionType = Form.useWatch('movementType', distributionForm);

  async function loadProof() {
    if (!id) {
      throw new Error('校正依頼番号が指定されていません。');
    }
    const loaded = await platformClient.getProof(id);
    setProof(loaded);
    receiveForm.setFieldsValue({
      items: defaultEffectiveReceiveItems(loaded, currentUser()?.displayName)
    });
    distributionForm.setFieldsValue({
      movementType: distributionForm.getFieldValue('movementType') ?? 'INTERNAL_DISTRIBUTION',
      movedDate: distributionForm.getFieldValue('movedDate') ?? todayDateString(),
      operatorName: distributionForm.getFieldValue('operatorName') ?? currentUser()?.displayName
    });
    feedbackForm.setFieldsValue({
      items: (loaded.sampleItems ?? []).map((item) => ({
        sampleItemId: item.sampleItemId,
        decision: item.feedback?.decision ?? 'OK',
        finalSelectedColorName: item.colorCandidates?.find((color) => color.finalSelected)?.colorName,
        reason: item.feedback?.reason,
        comment: item.feedback?.comment
      }))
    });
    setFeedbackTouched(false);
  }

  useEffect(() => {
    void loadProof().catch((caught) => message.error(caught instanceof Error ? caught.message : '受入情報の取得に失敗しました'));
  }, [id]);

  const main = proof?.main;
  const user = currentUser();
  const isAdmin = hasRole(user, ['ADMIN']);
  const latestRound = Math.max(...(proof?.rounds ?? []).map((round) => round.roundNo), main?.roundNo ?? 1);
  const hasNextRound = Boolean(main && main.roundNo < latestRound);
  const readonly = !main || hasNextRound || ['PROOF_APPROVED', 'COMPLETED', '済み完結'].includes(main.status);
  const canEditSales = hasRole(user, ['ADMIN', 'SALES', 'SALES_MANAGER']) && !readonly && main?.status === 'PROOF_SAMPLE_RECEIVING';
  const productionRows = useMemo(
    () => (proof?.sampleItems ?? []).filter(sampleRequiresProduction).map((item) => ({
      ...item,
      factoryToSales: shipmentQuantity(proof, item.sampleItemId, 'SALES'),
      factoryToCustomer: shipmentQuantity(proof, item.sampleItemId, 'CUSTOMER'),
      salesReceived: movementQuantity(proof, item.sampleItemId, 'SALES_EFFECTIVE_RECEIVE'),
      customerSent: movementQuantity(proof, item.sampleItemId, 'CUSTOMER_SEND'),
      internalDepartment: movementQuantity(proof, item.sampleItemId, 'INTERNAL_DISTRIBUTION'),
      salesKeep: movementQuantity(proof, item.sampleItemId, 'SALES_KEEP'),
      salesAvailable: salesAvailableQuantity(proof, item.sampleItemId)
    })),
    [proof]
  );
  const feedbackRows = useMemo(() => proof?.sampleItems ?? [], [proof]);
  const savedReproofReasonValues = useMemo(
    () => feedbackRows
      .filter((item) => requiresReproof(item.feedback?.decision))
      .map((item) => item.feedback?.reason?.trim() ?? '')
      .filter(Boolean),
    [feedbackRows]
  );
  const hasSavedReproofFeedback = savedReproofReasonValues.length > 0;
  const canCreateReproofRequest =
    hasRole(user, ['ADMIN', 'SALES', 'SALES_MANAGER']) &&
    main !== undefined &&
    !hasNextRound &&
    !['PROOF_APPROVED', 'COMPLETED', '済み完結'].includes(main.status) &&
    isReproofReadyStatus(main.status) &&
    hasSavedReproofFeedback &&
    !feedbackTouched &&
    !reproofResult;
  const canEditReproofComment =
    hasRole(user, ['ADMIN', 'SALES', 'SALES_MANAGER']) &&
    main !== undefined &&
    !hasNextRound &&
    !['PROOF_APPROVED', 'COMPLETED', '済み完結'].includes(main.status) &&
    !reproofResult &&
    (main.status === 'PROOF_SAMPLE_RECEIVING' || (isReproofReadyStatus(main.status) && hasSavedReproofFeedback));
  const totalFactoryToSales = productionRows.reduce((sum, item) => sum + item.factoryToSales, 0);
  const totalFactoryToCustomer = productionRows.reduce((sum, item) => sum + item.factoryToCustomer, 0);
  const totalSalesReceived = productionRows.reduce((sum, item) => sum + item.salesReceived, 0);
  const totalSalesDistributed = productionRows.reduce((sum, item) => sum + item.customerSent + item.internalDepartment, 0);
  const factoryToSalesShipments = (proof?.sampleShipments ?? []).filter((shipment) => shipment.destinationType === 'SALES');
  const salesDistributionMovements = (proof?.sampleStockMovements ?? []).filter((movement) => distributionMovementTypes.has(movement.movementType));
  const receiveSampleOptions = productionRows.map((item) => ({
    value: item.sampleItemId,
    label: `${item.itemName} / 工場→営業 ${item.factoryToSales} 件 / 未登録 ${Math.max(item.factoryToSales - item.salesReceived, 0)} 件`
  }));
  const distributionQuantityLimit = productionRows.length
    ? Math.max(0, Math.min(...productionRows.map((item) => item.salesAvailable)))
    : 0;

  useEffect(() => {
    if (distributionType !== 'CUSTOMER_SEND') {
      return;
    }
    distributionForm.setFieldsValue({
      destinationName: main?.customerName ?? ''
    });
  }, [distributionType, main?.customerName, distributionForm]);

  async function registerEffectiveReceive() {
    if (!id || !canEditSales) return;
    const values = await receiveForm.validateFields();
    const items = ((values.items ?? []) as EffectiveReceiveInputItem[]).filter((item) => item.sampleItemId && (item.quantity ?? 0) > 0);
    if (!items.length) {
      message.warning('保存対象の有効サンプル数量がありません');
      return;
    }
    let updated: ProofDetail | undefined;
    for (const item of items) {
      updated = await platformClient.createProofSampleStockMovement(id, {
        sampleItemId: item.sampleItemId!,
        sourceShipmentId: item.sourceShipmentId,
        movementType: 'SALES_EFFECTIVE_RECEIVE',
        destinationName: '営業有効サンプル',
        quantity: item.quantity!,
        movedDate: item.movedDate,
        operatorName: item.operatorName || user?.displayName,
        remark: item.remark
      });
    }
    if (updated) {
      setProof(updated);
    }
    message.success('営業有効サンプル数量を保存しました');
  }

  async function registerDistribution() {
    if (!id || !canEditSales) return;
    const values = await distributionForm.validateFields() as DistributionInput;
    const customerSend = values.movementType === 'CUSTOMER_SEND';
    const quantity = Number(values.quantity ?? 0);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      message.error('数量を入力してください');
      return;
    }
    if (quantity > distributionQuantityLimit) {
      message.error(`配布数量は営業配布可能残数（最大 ${distributionQuantityLimit} 件）以内で入力してください`);
      return;
    }
    try {
      const updated = await platformClient.createProofSampleStockMovementBatch(id, {
        movementType: values.movementType,
        destinationName: customerSend ? (main?.customerName ?? values.destinationName ?? '') : (values.destinationName ?? ''),
        quantity,
        movedDate: values.movedDate,
        operatorName: values.operatorName || user?.displayName,
        remark: values.remark
      });
      setProof(updated);
      distributionForm.resetFields();
      distributionForm.setFieldsValue({ movementType: 'INTERNAL_DISTRIBUTION', movedDate: todayDateString(), operatorName: user?.displayName });
      message.success('サンプル配布・発送記録を保存しました');
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : 'サンプル配布・発送記録の保存に失敗しました');
    }
  }

  async function saveStyleFeedback() {
    if (!id || !canEditSales) return;
    const values = await feedbackForm.validateFields();
    const rawFeedbackItems = (values.items ?? []).filter(hasSampleItem);
    await persistFinalColorSelections(rawFeedbackItems);
    const feedbackItems = normalizeFeedbackItems(rawFeedbackItems);
    const updated = await platformClient.saveProofSampleFeedback(id, {
      items: feedbackItems
    });
    setProof(updated);
    setFeedbackTouched(false);
    message.success('柄判定を保存しました');
    return updated;
  }

  async function createNextRoundFromReproofPatterns() {
    if (!id) return;
    if (!canCreateReproofRequest) {
      message.warning(feedbackTouched ? '先に結果を保存してください' : '保存済みの再校正柄がありません');
      return;
    }
    const result = await platformClient.createReproof(id, { reasonTypes: savedReproofReasonValues, comment, copyFiles: true });
    setReproofResult(result);
    setProof(result.proof);
    message.success(`再校正依頼 ${result.proofNo} を作成しました`);
  }

  async function registerFeedbackResult() {
    const values = await feedbackForm.validateFields();
    const feedbackItems = (values.items ?? []).filter(hasSampleItem);
    if (!feedbackItems.length) {
      message.warning('今回判定する柄がありません');
      return;
    }
    const updated = await saveStyleFeedback();
    if (!updated) {
      return;
    }
    const needsReproof = (updated.sampleItems ?? [])
      .some((item) => requiresReproof(item.feedback?.decision));
    if (!needsReproof && updated?.main?.caseNo) {
      navigate(`/production/${encodeURIComponent(updated.main.caseNo)}/instruction`);
    }
  }

  async function persistFinalColorSelections(items: FeedbackInputItem[]) {
    if (!id || !proof) return;
    const finalColorBySampleItem = new Map(
      items
        .filter((item) => item.sampleItemId && item.finalSelectedColorName)
        .map((item) => [item.sampleItemId!, item.finalSelectedColorName!])
    );
    if (!finalColorBySampleItem.size) {
      return;
    }
    await platformClient.saveProofSampleItems(id, {
      items: proof.sampleItems
        .map((item) => ({
          sampleItemId: item.sampleItemId,
          itemName: item.itemName,
          customerRequirement: item.customerRequirement,
          customerFileId: item.customerFileId,
          plannedQuantity: item.plannedQuantity,
          status: sampleRequirementStatus(item.status),
          sortOrder: item.sortOrder,
          colorCandidates: (item.colorCandidates ?? []).map((color) => ({
            colorCandidateId: color.colorCandidateId,
            colorName: color.colorName,
            plannedQuantity: color.plannedQuantity ?? 0,
            finalSelected: color.colorName === finalColorBySampleItem.get(item.sampleItemId)
          }))
        }))
    });
  }

  return (
    <div className="page">
      <PageHeader
        title="校正品受入・仕分け"
        breadcrumb={['校正管理', id ?? '—', '校正品受入・仕分け']}
        actions={
          <Space wrap>
            {isAdmin ? <AdminProofViewSwitcher proofNo={main?.proofNo ?? id} current="receiving" status={main?.status} factoryShareStatus={proof?.handoff?.factoryShareStatus} /> : null}
            {!isAdmin ? <Button disabled={!id} onClick={() => id && navigate(`/proofs/${id}`)}>戻る校正依頼書</Button> : null}
          </Space>
        }
      />

      <Card className="qf-card">
        <Space wrap size="large">
          <span>校正依頼番号: <strong>{main?.proofNo ?? id}</strong></span>
          <span>ケース番号: <strong>{main?.caseNo ?? '-'}</strong></span>
          <span>顧客: <strong>{main?.customerName ?? '-'}</strong></span>
          <span>商品: <strong>{main?.productName ?? '-'}</strong></span>
          <span>ラウンド: <strong>第{main?.roundNo ?? '-'}回</strong></span>
          <StatusTag status={main?.status ?? '未着手'} />
        </Space>
      </Card>

      <div className="proof-sales-summary-grid">
        <Card className="qf-card"><Statistic title="工場送付先営業" value={totalFactoryToSales} suffix="件" /></Card>
        <Card className="qf-card"><Statistic title="工場から顧客へ直送" value={totalFactoryToCustomer} suffix="件" /></Card>
        <Card className="qf-card"><Statistic title="営業済み登録受領" value={totalSalesReceived} suffix="件" /></Card>
        <Card className="qf-card"><Statistic title="営業済み登録配布" value={totalSalesDistributed} suffix="件" /></Card>
      </div>

      <Card className="qf-card" title="営業有効サンプル集計">
        <Table
          rowKey="sampleItemId"
          size="small"
          dataSource={productionRows}
          pagination={false}
          columns={[
            { title: '柄', dataIndex: 'itemName' },
            { title: '予定', dataIndex: 'plannedQuantity', render: (value?: number) => value ?? '-' },
            { title: '工場→営業', dataIndex: 'factoryToSales' },
            { title: '工場→顧客', dataIndex: 'factoryToCustomer' },
            { title: '営業有効サンプル', dataIndex: 'salesReceived' },
            { title: '顧客発送済み', dataIndex: 'customerSent' },
            { title: '内部部門', dataIndex: 'internalDepartment' },
            { title: '営業配布可能残数', dataIndex: 'salesAvailable' }
          ]}
        />
      </Card>

      <Card className="qf-card" title="登録営業有効サンプル">
        {!canEditSales ? (
          <Alert type="info" showIcon title="現行ラウンドは編集できません。営業有効サンプル登録は参照のみです。" style={{ marginBottom: 16 }} />
        ) : null}
        <Form form={receiveForm} layout="vertical" disabled={!canEditSales} onFinish={() => void registerEffectiveReceive()}>
          <Form.List name="items">
            {(fields) => (
              <Space direction="vertical" style={{ width: '100%' }}>
                {fields.map((field) => {
                  const sampleItemId = receiveForm.getFieldValue(['items', field.name, 'sampleItemId']);
                  const item = productionRows.find((row) => row.sampleItemId === sampleItemId) ?? productionRows[field.name];
                  const shipmentOptions = factoryToSalesShipments
                    .filter((shipment) => !sampleItemId || shipment.sampleItemId === sampleItemId)
                    .map((shipment) => ({
                      value: shipment.shipmentId,
                      label: `${shipment.itemName} / ${shipment.colorName ?? '色未設定'} / ${shipment.recipientName} / ${shipment.quantity}件`
                    }));
                  return (
                    <div className="proof-stock-form proof-sales-stock-form" key={field.key}>
                      <Form.Item label="柄" name={[field.name, 'sampleItemId']} rules={[{ required: true, message: '柄を選択してください' }]}>
                        <Select options={receiveSampleOptions} />
                      </Form.Item>
                      <Form.Item label="参考工場発送" name={[field.name, 'sourceShipmentId']}>
                        <Select allowClear options={shipmentOptions} />
                      </Form.Item>
                      <Form.Item label="営業受領有効サンプル数量" name={[field.name, 'quantity']} rules={[{ required: true, message: '数量を入力してください' }]}>
                        <InputNumber min={0} style={{ width: '100%' }} />
                      </Form.Item>
                      <Form.Item label="日付" name={[field.name, 'movedDate']} rules={[{ required: true, message: '日付を選択してください' }]}>
                        <Input type="date" />
                      </Form.Item>
                      <Form.Item label="担当者" name={[field.name, 'operatorName']}><Input /></Form.Item>
                      <Form.Item label="備考" name={[field.name, 'remark']}><Input placeholder={`工場送付先営業: ${item?.factoryToSales ?? 0}件`} /></Form.Item>
                    </div>
                  );
                })}
                <Button htmlType="submit" type="primary" disabled={!canEditSales}>有効サンプル数量を保存</Button>
              </Space>
            )}
          </Form.List>
        </Form>
      </Card>

      <Card className="qf-card" title="サンプル配布 / 発送">
        <Form form={distributionForm} layout="vertical" disabled={!canEditSales} onFinish={() => void registerDistribution()} initialValues={{ movementType: 'INTERNAL_DISTRIBUTION', movedDate: todayDateString(), operatorName: user?.displayName }}>
          <div className="proof-stock-form proof-sales-stock-form">
            <Form.Item label="登録種別" name="movementType" rules={[{ required: true }]}>
              <Select
                onChange={(value) => {
                  if (value === 'CUSTOMER_SEND') {
                    distributionForm.setFieldsValue({
                      destinationName: main?.customerName ?? ''
                    });
                  } else {
                    distributionForm.setFieldsValue({
                      quantity: undefined,
                      destinationName: undefined
                    });
                  }
                }}
                options={[
                  { value: 'INTERNAL_DISTRIBUTION', label: movementLabels.INTERNAL_DISTRIBUTION },
                  { value: 'CUSTOMER_SEND', label: movementLabels.CUSTOMER_SEND }
                ]}
              />
            </Form.Item>
            <Form.Item label={distributionType === 'INTERNAL_DISTRIBUTION' ? '社内部門' : '顧客'} name="destinationName" rules={[{ required: true, message: distributionType === 'INTERNAL_DISTRIBUTION' ? '部門を選択してください' : '顧客を入力してください' }]}>
              {distributionType === 'INTERNAL_DISTRIBUTION' ? (
                <Select
                  showSearch
                  options={departmentOptions}
                  placeholder="管理者が選択肢マスタ sample.department で管理"
                  notFoundContent="先にマスタ管理 > 選択肢マスタで部門を登録してください"
                />
              ) : (
                <Input disabled placeholder="案件情報から顧客名を反映します" />
              )}
            </Form.Item>
            <Form.Item
              label="柄ごと数量"
              name="quantity"
              rules={[
                { required: true, message: '数量を入力してください' },
                {
                  validator: async (_, value) => {
                    const quantity = Number(value ?? 0);
                    if (Number.isFinite(quantity) && quantity > distributionQuantityLimit) {
                      throw new Error(`営業配布可能残数 ${distributionQuantityLimit} 件以内で入力してください`);
                    }
                  }
                }
              ]}
            >
              <InputNumber min={1} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="日付" name="movedDate"><Input type="date" /></Form.Item>
            <Form.Item label="担当者" name="operatorName"><Input /></Form.Item>
            <Form.Item label="備考" name="remark"><Input /></Form.Item>
            <Button htmlType="submit" type="primary" disabled={!canEditSales}>配布記録を保存</Button>
          </div>
        </Form>
      </Card>

      <Card className="qf-card" title="営業サンプル流水">
        <Table
          rowKey="movementId"
          size="small"
          dataSource={salesDistributionMovements}
          pagination={false}
          columns={[
            { title: '柄', dataIndex: 'itemName' },
            { title: '種別', dataIndex: 'movementType', render: (value: string) => movementLabels[value] ?? value },
            { title: '送付先/部門/顧客', dataIndex: 'destinationName' },
            { title: '数量', dataIndex: 'quantity' },
            { title: '日付', dataIndex: 'movedDate', render: (value?: string) => value ?? '-' },
            { title: '担当者', dataIndex: 'operatorName', render: (value?: string) => value ?? '-' },
            { title: '備考', dataIndex: 'remark', render: (value?: string) => value ?? '-' }
          ]}
        />
      </Card>

      <Card className="qf-card" title="顧客フィードバック">
        <Alert type="info" showIcon title="顧客の受領確認はシステムでは行いません。営業がオフラインで取得したフィードバックを柄ごとに OK / NG として登録します。" />
        <Form form={feedbackForm} layout="vertical" style={{ marginTop: 16 }} disabled={!canEditSales} onValuesChange={() => setFeedbackTouched(true)}>
          <Form.List name="items">
            {(fields) => (
              <Space direction="vertical" style={{ width: '100%' }}>
                {fields.map((field) => {
                  const item = feedbackRows[field.name];
                  return (
                    <div className="proof-feedback-row" key={field.key}>
                      <Form.Item name={[field.name, 'sampleItemId']} hidden><Input /></Form.Item>
                      <strong>{item?.itemName ?? `柄${field.name + 1}`}</strong>
                      {item?.status === SAMPLE_NOT_REQUIRED ? <Alert type="info" showIcon title="この柄はサンプル提出不要として登録されています。" /> : null}
                      <Form.Item label="判定" name={[field.name, 'decision']} initialValue="OK">
                        <Radio.Group options={[{ value: 'OK', label: 'OK' }, { value: 'NG', label: 'NG' }]} />
                      </Form.Item>
                      <Form.Item
                        label="最終採用色"
                        name={[field.name, 'finalSelectedColorName']}
                        rules={[
                          {
                            validator: (_, value) => {
                              const decision = feedbackForm.getFieldValue(['items', field.name, 'decision']);
                              if (decision === 'OK' && (!value || !String(value).trim())) {
                                return Promise.reject(new Error('最終採用色を選択してください'));
                              }
                              return Promise.resolve();
                            }
                          }
                        ]}
                      >
                        <Select
                          allowClear
                          placeholder="下版へ反映する色"
                          options={(item?.colorCandidates ?? []).map((color) => ({ value: color.colorName, label: `${color.colorName} / ${color.plannedQuantity ?? 0}件` }))}
                        />
                      </Form.Item>
                      <Form.Item
                        label="NG内容 / 変更点"
                        name={[field.name, 'reason']}
                        rules={[
                          {
                            validator: (_, value) => {
                              const decision = feedbackForm.getFieldValue(['items', field.name, 'decision']);
                              if (requiresReproof(decision) && (!value || !String(value).trim())) {
                                return Promise.reject(new Error('NG内容 / 変更点を入力してください'));
                              }
                              return Promise.resolve();
                            }
                          }
                        ]}
                      >
                        <Input.TextArea rows={3} placeholder="例: 柄Bの青はNG。彩度を下げた色候補で再校正。" />
                      </Form.Item>
                      <Form.Item label="補足" name={[field.name, 'comment']}>
                        <Input.TextArea rows={2} placeholder="営業メモ、客户からの追加文言など" />
                      </Form.Item>
                    </div>
                  );
                })}
              </Space>
            )}
          </Form.List>
        </Form>
        <Input.TextArea rows={3} placeholder="再校正コメント" value={comment} onChange={(event) => setComment(event.target.value)} style={{ marginTop: 16 }} disabled={!canEditReproofComment} />
        <Space wrap style={{ marginTop: 16 }}>
          <PermissionButton permission="registerSampleFeedback" type="primary" icon={<SaveOutlined />} disabled={!canEditSales} onClick={() => void registerFeedbackResult()}>結果を保存</PermissionButton>
          <PermissionButton permission="registerSampleFeedback" disabled={!canCreateReproofRequest} onClick={() => void createNextRoundFromReproofPatterns()}>再校正依頼を作成</PermissionButton>
          {reproofResult ? <Button onClick={() => navigate(`/proofs/${reproofResult.proofNo}`)}>新しい校正依頼を開く</Button> : null}
        </Space>
      </Card>
      {reproofResult ? (
        <Card className="qf-card" title="新しい校正依頼">
          <Alert
            type="success"
            showIcon
            title={`${reproofResult.proofNo} / 第${reproofResult.roundNo}回校正`}
            description={`コピー元校正依頼: ${reproofResult.parentProofNo ?? id}`}
          />
        </Card>
      ) : null}
    </div>
  );
}
