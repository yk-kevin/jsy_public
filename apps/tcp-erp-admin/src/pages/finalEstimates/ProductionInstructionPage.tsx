import { InboxOutlined } from '@ant-design/icons';
import type { PlateRelease, ProductionInstruction, ProductionStatusHistory } from '@tcp/api-client';
import { Alert, Button, Card, DatePicker, Form, Input, InputNumber, Select, Space, Table, Upload, message } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/PageHeader';
import { platformClient } from '../../services/platformClient';
import { PermissionButton } from '../../auth/permissions';

export function ProductionInstructionPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [caseId, setCaseId] = useState<number>();
  const [plate, setPlate] = useState<PlateRelease>();
  const [instruction, setInstruction] = useState<ProductionInstruction>();
  const [statusHistory, setStatusHistory] = useState<ProductionStatusHistory[]>([]);

  async function load() {
    if (!id) {
      throw new Error('案件番号が指定されていません。');
    }
    const caseRecord = await platformClient.getCaseByNo(id);
    setCaseId(caseRecord.caseId);
    const [loadedPlate, loadedInstruction] = await Promise.all([
      platformClient.getPlateRelease(caseRecord.caseId),
      platformClient.getProductionInstruction(caseRecord.caseId)
    ]);
    setPlate(loadedPlate);
    setInstruction(loadedInstruction);
    setStatusHistory(await platformClient.getProductionStatusHistory(loadedInstruction.productionInstructionId));
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '生産連絡の取得に失敗しました'));
  }, [id]);

  const columns = [
    { title: '資料', dataIndex: 'name' },
    { title: '版数', dataIndex: 'version' },
    { title: '担当', dataIndex: 'owner' },
    { title: 'ステータス', dataIndex: 'status' }
  ];
  const historyColumns = [
    { title: '操作', dataIndex: 'action' },
    { title: '変更前', dataIndex: 'fromStatus' },
    { title: '変更後', dataIndex: 'toStatus' },
    { title: '日時', dataIndex: 'operatedAt' }
  ];
  const assets = [
    { key: 'spec', name: '仕様書', version: 'v2.0', owner: '制版', status: plate?.status ?? '準備済み' },
    { key: 'po', name: '工場発注書', version: 'v1.0', owner: '営業', status: instruction?.status ?? '準備中' },
    { key: 'bom', name: 'BOM', version: 'v1.1', owner: '生産管理', status: '確認待ち' }
  ];

  async function changeProductionStatus(toStatus: string, action: string) {
    if (!instruction) {
      return;
    }
    const updated = await platformClient.updateProductionStatus(instruction.productionInstructionId, { toStatus, action });
    setInstruction(updated);
    setStatusHistory(await platformClient.getProductionStatusHistory(updated.productionInstructionId));
    message.success(`${toStatus} に更新しました`);
  }

  return (
    <div className="page">
      <PageHeader title="下版・生産連絡" breadcrumb={['QuoteFlow', '最終見積', '下版・生産連絡']} />
      <Alert type="info" showIcon title="客户样品 OK 后，下版并生成生产联络。FAX 送信は現時点では記録のみです。" />
      <div className="two-column">
        <Card className="qf-card" title="生産連絡フォーム">
          <Form
            layout="vertical"
            initialValues={{ approvalContent: plate?.approvalContent, finalSpec: plate?.finalSpec, massQuantity: plate?.massQuantity, productionRoute: plate?.productionRoute }}
            onFinish={async (values) => {
              if (!caseId) {
                message.error('案件IDが取得できません。');
                return;
              }
              const created = await platformClient.createPlateRelease({ caseId, ...values, factoryId: 1 });
              setPlate(created);
              message.success('下版内容を保存しました');
            }}
          >
            <Form.Item label="校了内容" name="approvalContent"><Input.TextArea rows={3} /></Form.Item>
            <Form.Item label="最終仕様" name="finalSpec"><Input.TextArea rows={3} /></Form.Item>
            <div className="three-column">
              <Form.Item label="大部数" name="massQuantity"><InputNumber min={1} style={{ width: '100%' }} /></Form.Item>
              <Form.Item label="納品スケジュール" name="deliverySchedule"><DatePicker style={{ width: '100%' }} /></Form.Item>
              <Form.Item label="生産経路" name="productionRoute"><Select options={['自社工場', '外包工場', '海外工場'].map((value) => ({ value }))} /></Form.Item>
              <Form.Item label="工場"><Select options={[{ value: '東京第一工場' }, { value: '横浜印刷' }, { value: '深圳協力工場' }]} /></Form.Item>
              <Form.Item label="通知方式"><Select mode="multiple" options={['FAX', 'システム通知', 'メール'].map((value) => ({ value }))} /></Form.Item>
            </div>
            <Form.Item label="仕様書附件"><Upload beforeUpload={() => false}><Button icon={<InboxOutlined />}>アップロード</Button></Upload></Form.Item>
            <Form.Item label="工場発注書 / 仕入発注書"><Upload beforeUpload={() => false}><Button icon={<InboxOutlined />}>アップロード</Button></Upload></Form.Item>
            <Space>
              <PermissionButton permission="createProductionInstruction" type="primary" htmlType="submit">生産連絡を作成</PermissionButton>
              <PermissionButton permission="sendFactoryInstruction" onClick={async () => {
                if (!instruction) return;
                const updated = await platformClient.sendProductionInstruction(instruction.productionInstructionId);
                setInstruction(updated);
                setStatusHistory(await platformClient.getProductionStatusHistory(updated.productionInstructionId));
                message.success('工場へ送信しました');
              }}>工場へ送信</PermissionButton>
              <PermissionButton permission="advanceProductionStatus" onClick={() => void changeProductionStatus('生産中', '生産開始')}>生産開始にする</PermissionButton>
              <PermissionButton permission="advanceProductionStatus" onClick={() => void changeProductionStatus('生産完了', '生産完了')}>生産完了にする</PermissionButton>
              <PermissionButton permission="advanceProductionStatus" onClick={() => void changeProductionStatus('出荷済み', '出荷済み')}>出荷済みにする</PermissionButton>
              <Button onClick={() => navigate(`/purchases/${id}/receiving`)}>入荷確認へ進む</Button>
              <Button onClick={() => message.success('FAX送信済みにしました')}>FAX送信済みにする</Button>
            </Space>
          </Form>
        </Card>
        <Table rowKey="key" className="qf-card" title={() => '生产资料列表'} columns={columns} dataSource={assets} pagination={false} />
      </div>
      <Table rowKey="id" className="qf-card" title={() => '生産状態履歴'} columns={historyColumns} dataSource={statusHistory} pagination={false} />
    </div>
  );
}
