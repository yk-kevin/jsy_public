import { InboxOutlined } from '@ant-design/icons';
import type { BusinessFile, PlateRelease, ProductionInstruction, ProductionStatusHistory } from '@tcp/api-client';
import { Alert, Button, Card, DatePicker, Form, Input, InputNumber, Select, Space, Table, Upload, message } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PermissionButton } from '../../auth/permissions';
import { ActionStatusPanel } from '../../components/ActionStatusPanel';
import { DataRows } from '../../components/DataRows';
import { MobilePage } from '../../components/MobilePage';
import { StatusTag } from '../../components/StatusTag';
import { platformClient } from '../../services/platformClient';

export function ProductionInstructionPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [caseId, setCaseId] = useState<number>();
  const [plate, setPlate] = useState<PlateRelease>();
  const [instruction, setInstruction] = useState<ProductionInstruction>();
  const [statusHistory, setStatusHistory] = useState<ProductionStatusHistory[]>([]);
  const [files, setFiles] = useState<BusinessFile[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!id) throw new Error('案件番号が指定されていません。');
    const caseRecord = await platformClient.getCaseByNo(id);
    setCaseId(caseRecord.caseId);
    const [loadedPlate, loadedInstruction, loadedFiles] = await Promise.all([
      platformClient.getPlateRelease(caseRecord.caseId),
      platformClient.getProductionInstruction(caseRecord.caseId),
      platformClient.listBusinessFiles('case', String(caseRecord.caseId))
    ]);
    setPlate(loadedPlate);
    setInstruction(loadedInstruction);
    setFiles(loadedFiles);
    setStatusHistory(await platformClient.getProductionStatusHistory(loadedInstruction.productionInstructionId));
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '生産連絡の取得に失敗しました')).finally(() => setLoading(false));
  }, [id]);

  async function changeProductionStatus(toStatus: string, action: string) {
    if (!instruction) return;
    const updated = await platformClient.updateProductionStatus(instruction.productionInstructionId, { toStatus, action });
    setInstruction(updated);
    setStatusHistory(await platformClient.getProductionStatusHistory(updated.productionInstructionId));
    message.success(`${toStatus} に更新しました`);
  }

  async function uploadCaseFile(file: File, fileType: string) {
    if (!caseId) return false;
    const uploaded = await platformClient.uploadBusinessFile(file, { bizType: 'case', bizId: String(caseId), caseId, fileType });
    setFiles((current) => [uploaded, ...current]);
    message.success(`${file.name} を保存しました`);
    return false;
  }

  return (
    <MobilePage title="下版・生産連絡" breadcrumb={['QuoteFlow', '最終見積']} loading={loading} backTo="/workbench">
      <Alert type="info" showIcon title="顧客サンプル OK 後、下版内容を保存して工場へ共有します。FAX は送信済み記録として扱います。" />
      <ActionStatusPanel
        title="生産状態"
        status={instruction?.status ?? '未着手'}
        nextAction={instruction?.status === '出荷済み' ? '入荷確認' : '生産状態更新'}
        owner={instruction?.factoryName ?? '—'}
        actions={
          <>
            <PermissionButton permission="advanceProductionStatus" onClick={() => void changeProductionStatus('生産中', '生産開始')}>生産開始にする</PermissionButton>
            <PermissionButton permission="advanceProductionStatus" onClick={() => void changeProductionStatus('生産完了', '生産完了')}>生産完了にする</PermissionButton>
            <PermissionButton permission="advanceProductionStatus" onClick={() => void changeProductionStatus('出荷済み', '出荷済み')}>出荷済みにする</PermissionButton>
          </>
        }
      />

      <Card className="qf-card" title="生産連絡フォーム">
        <Form
          layout="vertical"
          initialValues={{ approvalContent: plate?.approvalContent, finalSpec: plate?.finalSpec, massQuantity: plate?.massQuantity, productionRoute: plate?.productionRoute }}
          onFinish={async (values) => {
            if (!caseId) {
              message.error('案件IDが取得できません。');
              return;
            }
            const created = await platformClient.createPlateRelease({ caseId, ...values });
            setPlate(created);
            message.success('下版内容を保存しました');
          }}
        >
          <Form.Item label="校了内容" name="approvalContent"><Input.TextArea rows={3} /></Form.Item>
          <Form.Item label="最終仕様" name="finalSpec"><Input.TextArea rows={3} /></Form.Item>
          <Form.Item label="大部数" name="massQuantity"><InputNumber min={1} style={{ width: '100%' }} /></Form.Item>
          <Form.Item label="納品スケジュール" name="deliverySchedule"><DatePicker style={{ width: '100%' }} /></Form.Item>
          <Form.Item label="生産経路" name="productionRoute"><Select options={['自社工場', '外包工場', '海外工場'].map((value) => ({ value }))} /></Form.Item>
          <Form.Item label="通知方式" name="notificationMethod"><Select mode="multiple" options={['FAX', 'システム通知', 'メール'].map((value) => ({ value }))} /></Form.Item>
          <Space wrap>
            <PermissionButton permission="createProductionInstruction" type="primary" htmlType="submit">生産連絡を作成</PermissionButton>
            <PermissionButton permission="sendFactoryInstruction" onClick={async () => {
              if (!instruction) return;
              const updated = await platformClient.sendProductionInstruction(instruction.productionInstructionId);
              setInstruction(updated);
              setStatusHistory(await platformClient.getProductionStatusHistory(updated.productionInstructionId));
              message.success('工場へ送信しました');
            }}>工場へ送信</PermissionButton>
            <Button onClick={() => navigate(`/purchases/${id}/receiving`)}>入荷確認へ進む</Button>
          </Space>
        </Form>
      </Card>

      <Card className="qf-card" title="生産資料">
        <Space wrap>
          <Upload showUploadList={false} beforeUpload={(file) => uploadCaseFile(file, 'spec')}>
            <Button icon={<InboxOutlined />}>仕様書アップロード</Button>
          </Upload>
          <Upload showUploadList={false} beforeUpload={(file) => uploadCaseFile(file, 'purchase_order')}>
            <Button icon={<InboxOutlined />}>発注書アップロード</Button>
          </Upload>
          <Upload showUploadList={false} beforeUpload={(file) => uploadCaseFile(file, 'bom')}>
            <Button icon={<InboxOutlined />}>BOMアップロード</Button>
          </Upload>
        </Space>
        <Table rowKey="id" size="small" style={{ marginTop: 12 }} columns={[
          { title: '種別', dataIndex: 'fileType' },
          { title: 'ファイル', dataIndex: 'fileName', render: (value: string, record: BusinessFile) => <a href={record.fileUrl} target="_blank" rel="noreferrer">{value}</a> },
          { title: '日時', dataIndex: 'uploadedAt' }
        ]} dataSource={files.filter((file) => ['spec', 'purchase_order', 'bom', 'production_file'].includes(file.fileType))} pagination={false} scroll={{ x: 620 }} />
      </Card>

      <Card className="qf-card" title="生産連絡概要">
        <DataRows rows={[
          { label: '下版状態', value: <StatusTag status={plate?.status ?? '未着手'} /> },
          { label: '生産連絡', value: <StatusTag status={instruction?.status ?? '未着手'} /> },
          { label: '工場', value: instruction?.factoryName ?? plate?.factoryName ?? '—' },
          { label: '送信日時', value: instruction?.sentAt ?? '—' }
        ]} />
      </Card>

      <Table rowKey="id" size="small" columns={[
        { title: '操作', dataIndex: 'action' },
        { title: '変更前', dataIndex: 'fromStatus' },
        { title: '変更後', dataIndex: 'toStatus' },
        { title: '日時', dataIndex: 'operatedAt' }
      ]} dataSource={statusHistory} pagination={false} scroll={{ x: 780 }} />
    </MobilePage>
  );
}
