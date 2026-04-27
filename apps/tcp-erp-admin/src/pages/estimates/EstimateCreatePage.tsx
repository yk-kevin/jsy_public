import { InboxOutlined } from '@ant-design/icons';
import { Button, Card, DatePicker, Form, Input, InputNumber, Select, Space, Upload, message } from 'antd';
import type { UploadFile } from 'antd';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/PageHeader';
import { platformClient } from '../../services/platformClient';

const { Dragger } = Upload;

export function EstimateCreatePage() {
  const navigate = useNavigate();

  return (
    <div className="page">
      <PageHeader title="案件作成" breadcrumb={['QuoteFlow', '見積案件', '案件作成']} />
      <Form
        layout="vertical"
        onFinish={async (values) => {
          try {
            const created = await platformClient.createCase({
              customerName: values.customer,
              productName: values.product,
              productCategory: values.category,
              expectedQuantity: values.initialQty,
              expectedDeliveryDate: values.delivery?.format?.('YYYY-MM-DD')
            });
            await platformClient.createQuoteInstruction({
              caseId: created.caseId,
              productName: values.product,
              expectedQuantity: values.initialQty ?? 1,
              remark: values.memo
            });
            const files = ((values.attachments as UploadFile[] | undefined) ?? []).filter((file) => file.originFileObj);
            await Promise.all(
              files.map((file) =>
                platformClient.uploadFile(file.originFileObj as File, {
                  businessDomain: 'quote',
                  businessType: 'estimate-attachment',
                  businessId: String(created.caseId)
                })
              )
            );
            message.success('案件を保存しました');
            navigate(`/estimates/${created.caseNo}/calculation`);
          } catch (caught) {
            message.error(caught instanceof Error ? caught.message : '案件保存に失敗しました');
          }
        }}
      >
        <div className="two-column">
          <div className="page">
            <Card className="qf-card" title="顧客情報">
              <div className="three-column">
                <Form.Item label="顧客名" name="customer" rules={[{ required: true }]}><Input /></Form.Item>
                <Form.Item label="担当者名" name="contact"><Input /></Form.Item>
                <Form.Item label="メール" name="email"><Input /></Form.Item>
                <Form.Item label="電話番号" name="tel"><Input /></Form.Item>
              </div>
            </Card>
            <Card className="qf-card" title="商品情報">
              <div className="three-column">
                <Form.Item label="商品カテゴリ" name="category"><Select options={[{ value: '印刷物' }, { value: '冊子' }, { value: '販促' }]} /></Form.Item>
                <Form.Item label="商品名" name="product" rules={[{ required: true }]}><Input /></Form.Item>
                <Form.Item label="サイズ" name="size"><Input /></Form.Item>
                <Form.Item label="材質" name="material"><Input /></Form.Item>
                <Form.Item label="印刷方式" name="print"><Select options={[{ value: 'オフセット' }, { value: 'オンデマンド' }]} /></Form.Item>
                <Form.Item label="加工方式" name="process"><Input /></Form.Item>
              </div>
            </Card>
            <Card className="qf-card" title="数量・納期">
              <div className="three-column">
                <Form.Item label="初始数量" name="initialQty"><InputNumber min={1} style={{ width: '100%' }} /></Form.Item>
                <Form.Item label="数量候補" name="qtyCandidates"><Select mode="tags" placeholder="5400, 10800, 16200" /></Form.Item>
                <Form.Item label="希望納期" name="delivery"><DatePicker style={{ width: '100%' }} /></Form.Item>
                <Form.Item label="初回回答期限" name="answerDue"><DatePicker style={{ width: '100%' }} /></Form.Item>
              </div>
            </Card>
          </div>
          <div className="page">
            <Card className="qf-card" title="添付資料">
              <Form.Item name="attachments" valuePropName="fileList" getValueFromEvent={(event) => event?.fileList}>
                <Dragger beforeUpload={() => false} multiple>
                <p className="ant-upload-drag-icon"><InboxOutlined /></p>
                <p>顧客資料をアップロード</p>
                </Dragger>
              </Form.Item>
            </Card>
            <Card className="qf-card" title="備考">
              <Form.Item name="memo"><Input.TextArea rows={8} /></Form.Item>
              <Space>
                <Button>下書き保存</Button>
                <Button type="primary" htmlType="submit">見積概算へ進む</Button>
              </Space>
            </Card>
          </div>
        </div>
      </Form>
    </div>
  );
}
