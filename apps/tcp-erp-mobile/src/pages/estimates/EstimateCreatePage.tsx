import { InboxOutlined, PlusOutlined } from '@ant-design/icons';
import type { PlatformCustomer, PlatformCustomerContact, PlatformProductType } from '@tcp/api-client';
import type { UploadFile } from 'antd';
import { Button, Card, DatePicker, Form, Input, InputNumber, Modal, Select, Upload, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MobilePage } from '../../components/MobilePage';
import { platformClient } from '../../services/platformClient';

const { Dragger } = Upload;
const { RangePicker } = DatePicker;

function normalizeQuantityCandidates(value: unknown) {
  const rawValues = Array.isArray(value) ? value : [];
  const quantities = rawValues
    .map((item) => Number(String(item).replace(/[,\s]/g, '')))
    .filter((quantity) => Number.isFinite(quantity) && quantity > 0)
    .map((quantity) => Math.trunc(quantity));
  return [...new Set(quantities)].sort((left, right) => left - right);
}

export function EstimateCreatePage() {
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [customers, setCustomers] = useState<PlatformCustomer[]>([]);
  const [contacts, setContacts] = useState<PlatformCustomerContact[]>([]);
  const [productTypes, setProductTypes] = useState<PlatformProductType[]>([]);
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number>();

  async function loadMasters() {
    const [loadedCustomers, loadedContacts, loadedProductTypes] = await Promise.all([
      platformClient.listCustomers(),
      platformClient.listCustomerContacts(),
      platformClient.listProductTypes()
    ]);
    setCustomers(loadedCustomers);
    setContacts(loadedContacts);
    setProductTypes(loadedProductTypes);
  }

  useEffect(() => {
    void loadMasters().catch((caught) => message.error(caught instanceof Error ? caught.message : 'マスタ取得に失敗しました'));
  }, []);

  const contactOptions = useMemo(
    () =>
      contacts
        .filter((item) => !selectedCustomerId || item.customerId === selectedCustomerId)
        .map((item) => ({ value: item.contactId, label: `${item.contactName}${item.department ? ` / ${item.department}` : ''}` })),
    [contacts, selectedCustomerId]
  );

  return (
    <MobilePage title="案件作成" breadcrumb={['QuoteFlow', '見積案件']} backTo="/estimates">
      <Form
        form={form}
        layout="vertical"
        onFinish={async (values) => {
          try {
            const selectedCustomer = customers.find((item) => item.customerId === values.customerId);
            const quantityCandidates = normalizeQuantityCandidates(values.qtyCandidates);
            const expectedQuantity = quantityCandidates[0];
            const deliveryRange = values.deliveryRange as Array<{ format: (format: string) => string }> | undefined;
            const created = await platformClient.createCase({
              caseNo: values.caseNo,
              customerId: values.customerId,
              customerName: selectedCustomer?.customerName ?? values.customerName,
              customerContactId: values.customerContactId,
              productName: values.productName,
              productCategory: values.productCategory,
              expectedQuantity,
              styleCount: values.styleCount,
              expectedDeliveryStartDate: deliveryRange?.[0]?.format('YYYY-MM-DD'),
              expectedDeliveryEndDate: deliveryRange?.[1]?.format('YYYY-MM-DD'),
              expectedDeliveryDate: values.answerDue?.format?.('YYYY-MM-DD')
            });
            if (quantityCandidates.length) {
              await platformClient.setCaseQuantityTiers(created.caseId, quantityCandidates);
            }
            if (expectedQuantity) {
              await platformClient.createQuoteInstruction({
                caseId: created.caseId,
                productName: values.productName,
                expectedQuantity,
                remark: values.remark
              });
            }
            const files = ((values.attachments as UploadFile[] | undefined) ?? []).filter((file) => file.originFileObj);
            await Promise.all(
              files.map((file) =>
                platformClient.uploadBusinessFile(file.originFileObj as File, {
                  bizType: 'case',
                  bizId: String(created.caseId),
                  caseId: created.caseId,
                  fileType: 'customer_original'
                })
              )
            );
            message.success('案件を作成しました');
            navigate(`/estimates/${encodeURIComponent(created.caseNo)}/calculation`);
          } catch (caught) {
            message.error(caught instanceof Error ? caught.message : '案件作成に失敗しました');
          }
        }}
      >
        <Card className="qf-card" title="顧客・案件">
          <Form.Item label="案件番号" name="caseNo" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item label="顧客" name="customerId" rules={[{ required: true }]}>
            <Select
              showSearch
              optionFilterProp="label"
              options={customers.map((item) => ({ value: item.customerId, label: item.customerName }))}
              onChange={setSelectedCustomerId}
              dropdownRender={(menu) => (
                <>
                  {menu}
                  <Button type="link" icon={<PlusOutlined />} onClick={() => setCustomerModalOpen(true)}>顧客を追加</Button>
                </>
              )}
            />
          </Form.Item>
          <Form.Item label="顧客担当" name="customerContactId">
            <Select
              allowClear
              options={contactOptions}
              dropdownRender={(menu) => (
                <>
                  {menu}
                  <Button type="link" icon={<PlusOutlined />} disabled={!selectedCustomerId} onClick={() => setContactModalOpen(true)}>担当者を追加</Button>
                </>
              )}
            />
          </Form.Item>
        </Card>

        <Card className="qf-card" title="商品・数量">
          <Form.Item label="商品名" name="productName" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item label="商品タイプ" name="productCategory">
            <Select options={productTypes.map((item) => ({ value: item.productTypeName, label: item.productTypeName }))} />
          </Form.Item>
          <Form.Item label="数量候補" name="qtyCandidates">
            <Select mode="tags" placeholder="数量を入力（3件推奨）" />
          </Form.Item>
          <Form.Item label="柄数" name="styleCount" rules={[{ required: true, message: '柄数を入力してください' }]}>
            <InputNumber min={1} precision={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="希望納期" name="deliveryRange">
            <RangePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="初回回答期限" name="answerDue">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="備考" name="remark">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Card>

        <Card className="qf-card" title="資料">
          <Form.Item label="顧客資料・入稿データ" name="attachments" valuePropName="fileList" getValueFromEvent={(event) => event?.fileList ?? []}>
            <Dragger beforeUpload={() => false} multiple>
              <p className="ant-upload-drag-icon"><InboxOutlined /></p>
              <p>ファイルを選択</p>
            </Dragger>
          </Form.Item>
        </Card>

        <Button type="primary" htmlType="submit" block>
          案件を作成
        </Button>
      </Form>

      <Modal title="顧客を追加" open={customerModalOpen} okText="保存" cancelText="キャンセル" onCancel={() => setCustomerModalOpen(false)} onOk={async () => {
        const customerName = form.getFieldValue('newCustomerName');
        if (!customerName) {
          message.warning('顧客名を入力してください');
          return;
        }
        const created = await platformClient.createCustomer({ customerName, status: 'ACTIVE' });
        setCustomers((current) => [created, ...current]);
        form.setFieldValue('customerId', created.customerId);
        setSelectedCustomerId(created.customerId);
        setCustomerModalOpen(false);
      }}>
        <Form form={form} layout="vertical">
          <Form.Item label="顧客名" name="newCustomerName">
            <Input />
          </Form.Item>
        </Form>
      </Modal>

      <Modal title="担当者を追加" open={contactModalOpen} okText="保存" cancelText="キャンセル" onCancel={() => setContactModalOpen(false)} onOk={async () => {
        const contactName = form.getFieldValue('newContactName');
        if (!selectedCustomerId || !contactName) {
          message.warning('顧客と担当者名を入力してください');
          return;
        }
        const created = await platformClient.createCustomerContact({ customerId: selectedCustomerId, contactName, status: 'ACTIVE' });
        setContacts((current) => [created, ...current]);
        form.setFieldValue('customerContactId', created.contactId);
        setContactModalOpen(false);
      }}>
        <Form form={form} layout="vertical">
          <Form.Item label="担当者名" name="newContactName">
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </MobilePage>
  );
}
