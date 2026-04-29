import { InboxOutlined, PlusOutlined } from '@ant-design/icons';
import type { PlatformCustomer, PlatformCustomerContact, PlatformProductType } from '@tcp/api-client';
import { Button, Card, DatePicker, Form, Input, InputNumber, Modal, Select, Space, Upload, message } from 'antd';
import type { UploadFile } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/PageHeader';
import { loadSession, platformClient } from '../../services/platformClient';

const { Dragger } = Upload;
const { RangePicker } = DatePicker;

function normalizeQuantityCandidates(value: unknown, fallback?: number) {
  const rawValues = Array.isArray(value) ? value : [];
  const quantities = rawValues
    .map((item) => Number(String(item).replace(/[,\s]/g, '')))
    .filter((quantity) => Number.isFinite(quantity) && quantity > 0)
    .map((quantity) => Math.trunc(quantity));
  if (!quantities.length && fallback && fallback > 0) {
    quantities.push(Math.trunc(fallback));
  }
  return [...new Set(quantities)].sort((left, right) => left - right);
}

export function EstimateCreatePage() {
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [customerForm] = Form.useForm();
  const [customerOpen, setCustomerOpen] = useState(false);
  const [customers, setCustomers] = useState<PlatformCustomer[]>([]);
  const [contacts, setContacts] = useState<PlatformCustomerContact[]>([]);
  const [productTypes, setProductTypes] = useState<PlatformProductType[]>([]);
  const currentUser = loadSession()?.user;

  async function loadMasters() {
    const [customerRows, contactRows, typeRows] = await Promise.all([
      platformClient.listCustomers(),
      platformClient.listCustomerContacts(),
      platformClient.listProductTypes()
    ]);
    setCustomers(customerRows);
    setContacts(contactRows);
    setProductTypes(typeRows.filter((item) => item.status === 'ACTIVE'));
  }

  useEffect(() => {
    void loadMasters().catch((caught) => message.error(caught instanceof Error ? caught.message : 'マスタ取得に失敗しました'));
  }, []);

  const selectedCustomerId = Form.useWatch('customerId', form);
  const contactsForCustomer = useMemo(
    () => contacts.filter((contact) => !selectedCustomerId || contact.customerId === selectedCustomerId),
    [contacts, selectedCustomerId]
  );

  function applyCustomer(customer?: PlatformCustomer) {
    if (!customer) return;
    form.setFieldsValue({
      customerId: customer.customerId,
      customerName: customer.customerName,
      postalCode: customer.postalCode,
      email: customer.email,
      tel: customer.phone,
      address: customer.address
    });
  }

  function applyContact(contact?: PlatformCustomerContact) {
    if (!contact) return;
    const customer = customers.find((item) => item.customerId === contact.customerId);
    applyCustomer(customer);
    form.setFieldsValue({
      customerContactId: contact.contactId,
      contactName: contact.contactName,
      contactDepartment: contact.department,
      contactPosition: contact.positionName,
      email: contact.email ?? customer?.email,
      tel: contact.phone ?? customer?.phone
    });
  }

  return (
    <div className="page">
      <PageHeader title="案件作成" breadcrumb={['QuoteFlow', '見積案件', '案件作成']} />
      <Form
        form={form}
        layout="vertical"
        onFinish={async (values) => {
          try {
            const deliveryRange = values.deliveryRange as { format?: (format: string) => string }[] | undefined;
            const quantityCandidates = normalizeQuantityCandidates(values.qtyCandidates, values.initialQty);
            const expectedQuantity = values.initialQty ?? quantityCandidates[0];
            const created = await platformClient.createCase({
              caseNo: values.caseNo,
              customerId: values.customerId,
              customerName: values.customerName,
              customerContactId: values.customerContactId,
              salesUserId: currentUser?.userId,
              salesGroup: currentUser?.salesGroup,
              productName: values.productName,
              productCategory: values.category,
              expectedQuantity,
              expectedDeliveryDate: deliveryRange?.[1]?.format?.('YYYY-MM-DD'),
              expectedDeliveryStartDate: deliveryRange?.[0]?.format?.('YYYY-MM-DD'),
              expectedDeliveryEndDate: deliveryRange?.[1]?.format?.('YYYY-MM-DD')
            });
            if (quantityCandidates.length) {
              await platformClient.setCaseQuantityTiers(created.caseId, quantityCandidates);
            }
            await platformClient.createQuoteInstruction({
              caseId: created.caseId,
              requestedBy: currentUser?.userId,
              productName: values.productName,
              expectedQuantity: expectedQuantity ?? 1,
              remark: values.memo
            });
            const files = ((values.attachments as UploadFile[] | undefined) ?? []).filter((file) => file.originFileObj);
            await Promise.all(
              files.map((file) =>
                platformClient.uploadBusinessFile(file.originFileObj as File, {
                  bizType: 'case',
                  bizId: String(created.caseId),
                  caseId: created.caseId,
                  fileType: 'customer_original',
                  remark: '営業上传客户原始资料'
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
            <Card className="qf-card" title="案件情報">
              <div className="three-column">
                <Form.Item label="案件ID" name="caseNo" rules={[{ required: true }]}><Input /></Form.Item>
                <Form.Item label="商品タイプ" name="category" rules={[{ required: true }]}>
                  <Select options={productTypes.map((item) => ({ value: item.productTypeName, label: item.productTypeName }))} />
                </Form.Item>
                <Form.Item label="商品名" name="productName" rules={[{ required: true }]}><Input /></Form.Item>
              </div>
            </Card>
            <Card
              className="qf-card"
              title="顧客情報"
              extra={<Button icon={<PlusOutlined />} onClick={() => setCustomerOpen(true)}>顧客を追加</Button>}
            >
              <div className="three-column">
                <Form.Item label="顧客" name="customerId" rules={[{ required: true }]}>
                  <Select
                    showSearch
                    optionFilterProp="label"
                    options={customers.map((customer) => ({ value: customer.customerId, label: customer.customerName }))}
                    onChange={(value) => applyCustomer(customers.find((customer) => customer.customerId === value))}
                  />
                </Form.Item>
                <Form.Item label="客户担当" name="customerContactId">
                  <Select
                    showSearch
                    optionFilterProp="label"
                    options={contactsForCustomer.map((contact) => ({ value: contact.contactId, label: `${contact.customerName} / ${contact.contactName}` }))}
                    onChange={(value) => applyContact(contacts.find((contact) => contact.contactId === value))}
                  />
                </Form.Item>
                <Form.Item label="客户担当を直接検索">
                  <Select
                    showSearch
                    optionFilterProp="label"
                    options={contacts.map((contact) => ({ value: contact.contactId, label: `${contact.customerName} / ${contact.contactName}` }))}
                    onChange={(value) => applyContact(contacts.find((contact) => contact.contactId === value))}
                  />
                </Form.Item>
                <Form.Item label="顧客名" name="customerName" rules={[{ required: true }]}><Input /></Form.Item>
                <Form.Item label="郵便番号" name="postalCode"><Input disabled /></Form.Item>
                <Form.Item label="客户担当名" name="contactName"><Input disabled /></Form.Item>
                <Form.Item label="所属部門" name="contactDepartment"><Input disabled /></Form.Item>
                <Form.Item label="职位" name="contactPosition"><Input disabled /></Form.Item>
                <Form.Item label="メール" name="email"><Input disabled /></Form.Item>
                <Form.Item label="電話番号" name="tel"><Input disabled /></Form.Item>
                <Form.Item label="住所" name="address"><Input disabled /></Form.Item>
              </div>
            </Card>
            <Card className="qf-card" title="数量・納期">
              <div className="three-column">
                <Form.Item label="初期数量" name="initialQty"><InputNumber min={1} style={{ width: '100%' }} /></Form.Item>
                <Form.Item label="数量候補" name="qtyCandidates"><Select mode="tags" placeholder="数量を入力（3件推奨）" /></Form.Item>
                <Form.Item label="希望納期" name="deliveryRange"><RangePicker style={{ width: '100%' }} /></Form.Item>
                <Form.Item label="初回回答期限" name="answerDue"><DatePicker style={{ width: '100%' }} /></Form.Item>
              </div>
            </Card>
          </div>
          <div className="page">
            <Card className="qf-card" title="顧客原始資料">
              <Form.Item name="attachments" valuePropName="fileList" getValueFromEvent={(event) => event?.fileList}>
                <Dragger beforeUpload={() => false} multiple>
                  <p className="ant-upload-drag-icon"><InboxOutlined /></p>
                  <p>原图片・PDF・顧客資料をアップロード</p>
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
      <Modal
        title="顧客・客户担当を追加"
        open={customerOpen}
        onCancel={() => setCustomerOpen(false)}
        onOk={() => customerForm.submit()}
        destroyOnClose
      >
        <Form
          form={customerForm}
          layout="vertical"
          onFinish={async (values) => {
            const customer = await platformClient.createCustomer(values);
            const contact = values.contactName
              ? await platformClient.createCustomerContact({
                  customerId: customer.customerId,
                  contactName: values.contactName,
                  department: values.contactDepartment,
                  positionName: values.positionName,
                  email: values.email,
                  phone: values.phone
                })
              : undefined;
            await loadMasters();
            applyCustomer(customer);
            if (contact) applyContact(contact);
            setCustomerOpen(false);
            customerForm.resetFields();
          }}
        >
          <Form.Item label="顧客名" name="customerName" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="郵便番号" name="postalCode"><Input /></Form.Item>
          <Form.Item label="住所" name="address"><Input /></Form.Item>
          <Form.Item label="客户担当" name="contactName"><Input /></Form.Item>
          <Form.Item label="客户担当所属部門" name="contactDepartment"><Input /></Form.Item>
          <Form.Item label="职位" name="positionName"><Input /></Form.Item>
          <Form.Item label="メール" name="email"><Input /></Form.Item>
          <Form.Item label="電話" name="phone"><Input /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
