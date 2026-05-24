import { PlusOutlined } from '@ant-design/icons';
import type { PlatformCustomer, PlatformCustomerContact, PlatformProduct, PlatformSpecTemplate } from '@tcp/api-client';
import { Button, Card, DatePicker, Form, Input, InputNumber, Modal, Select, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/PageHeader';
import { loadSession, platformClient } from '../../services/platformClient';
import { normalizeQuantityCandidates } from '../../utils/quantityCandidates';

const { RangePicker } = DatePicker;

function productOptionLabel(product: PlatformProduct) {
  return [product.productCode, product.productName, product.productCategory].filter(Boolean).join(' / ');
}

export function EstimateCreatePage() {
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [customerForm] = Form.useForm();
  const [customerOpen, setCustomerOpen] = useState(false);
  const [customers, setCustomers] = useState<PlatformCustomer[]>([]);
  const [contacts, setContacts] = useState<PlatformCustomerContact[]>([]);
  const [products, setProducts] = useState<PlatformProduct[]>([]);
  const [specTemplates, setSpecTemplates] = useState<PlatformSpecTemplate[]>([]);
  const currentUser = loadSession()?.user;

  async function loadMasters() {
    const [customerRows, contactRows, productRows, specTemplateRows] = await Promise.all([
      platformClient.listCustomers(),
      platformClient.listCustomerContacts(),
      platformClient.listProducts(),
      platformClient.listSpecTemplates()
    ]);
    setCustomers(Array.isArray(customerRows) ? customerRows : []);
    setContacts(Array.isArray(contactRows) ? contactRows : []);
    setProducts((Array.isArray(productRows) ? productRows : []).filter((item) => item.status === 'ACTIVE'));
    setSpecTemplates((Array.isArray(specTemplateRows) ? specTemplateRows : []).filter((item) => item.status === 'ACTIVE'));
  }

  useEffect(() => {
    void loadMasters().catch((caught) => message.error(caught instanceof Error ? caught.message : 'マスタ取得に失敗しました'));
  }, []);

  const selectedCustomerId = Form.useWatch('customerId', form);
  const selectedProductId = Form.useWatch('productId', form);
  const contactsForCustomer = useMemo(
    () => contacts.filter((contact) => !selectedCustomerId || Number(contact.customerId) === Number(selectedCustomerId)),
    [contacts, selectedCustomerId]
  );

  useEffect(() => {
    if (!selectedCustomerId || !selectedProductId) {
      form.setFieldsValue({ specTemplateId: undefined });
      return;
    }
    let mounted = true;
    platformClient
      .matchSpecTemplate(Number(selectedCustomerId), Number(selectedProductId))
      .then((template) => {
        if (mounted) {
          form.setFieldsValue({ specTemplateId: template.specTemplateId });
        }
      })
      .catch(() => {
        if (mounted) {
          form.setFieldsValue({ specTemplateId: undefined });
        }
      });
    return () => {
      mounted = false;
    };
  }, [form, selectedCustomerId, selectedProductId]);

  function clearContactFields() {
    form.setFieldsValue({
      customerContactId: undefined,
      contactName: undefined,
      contactDepartment: undefined,
      contactPosition: undefined
    });
  }

  function applyCustomer(customer?: PlatformCustomer, options?: { clearContact?: boolean }) {
    if (!customer) return;
    const defaultContact = customer.defaultContact ?? contacts.find((contact) => contact.customerId === customer.customerId && contact.isDefaultContact);
    const defaultAddress = customer.defaultAddress;
    form.setFieldsValue({
      customerId: customer.customerId,
      customerName: customer.customerName,
      customerContactId: options?.clearContact ? undefined : defaultContact?.contactId,
      postalCode: defaultAddress?.postalCode,
      email: options?.clearContact ? undefined : defaultContact?.email,
      tel: options?.clearContact ? undefined : defaultContact?.phone,
      address: defaultAddress?.address,
      contactName: options?.clearContact ? undefined : defaultContact?.contactName,
      contactDepartment: options?.clearContact ? undefined : defaultContact?.department,
      contactPosition: options?.clearContact ? undefined : defaultContact?.positionName
    });
    if (options?.clearContact) {
      clearContactFields();
    }
  }

  function applyContact(contact?: PlatformCustomerContact) {
    if (!contact) {
      clearContactFields();
      return;
    }
    const customer = customers.find((item) => item.customerId === contact.customerId);
    applyCustomer(customer);
    form.setFieldsValue({
      customerContactId: contact.contactId,
      contactName: contact.contactName,
      contactDepartment: contact.department,
      contactPosition: contact.positionName,
      email: contact.email,
      tel: contact.phone
    });
  }

  function applyProduct(product?: PlatformProduct) {
    form.setFieldsValue({
      productId: product?.productId,
      productName: product?.productName,
      category: product?.productCategory
    });
  }

  return (
    <div className="page">
      <PageHeader title="新規案件" breadcrumb={['QuoteFlow', '案件管理', '新規案件']} />
      <Form
        form={form}
        layout="vertical"
        onFinish={async (values) => {
          try {
            const deliveryRange = values.deliveryRange as { format?: (format: string) => string }[] | undefined;
            const quantityCandidates = normalizeQuantityCandidates(values.qtyCandidates);
            const expectedQuantity = quantityCandidates[0];
            if (!expectedQuantity) {
              message.error('数量候補を1件以上入力してください');
              return;
            }
            const created = await platformClient.createCase({
              caseNo: values.caseNo,
              customerId: values.customerId,
              customerName: values.customerName,
              customerContactId: values.customerContactId,
              productId: values.productId,
              specTemplateId: values.specTemplateId,
              salesUserId: currentUser?.userId,
              salesGroup: currentUser?.salesGroup,
              productName: values.productName,
              productCategory: values.category,
              expectedQuantity,
              expectedQuantityCandidates: quantityCandidates,
              styleCount: values.styleCount,
              expectedDeliveryDate: values.answerDue?.format?.('YYYY-MM-DD'),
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
              expectedQuantity
            });
            message.success('案件を保存しました');
            navigate(`/estimates/${created.caseNo}/calculation`);
          } catch (caught) {
            message.error(caught instanceof Error ? caught.message : '案件保存に失敗しました');
          }
        }}
      >
        <div className="page">
          <Card className="qf-card" title="案件情報">
            <div className="three-column">
              <Form.Item label="案件ID" name="caseNo" rules={[{ required: true }]}><Input /></Form.Item>
              <Form.Item label="商品" name="productId" rules={[{ required: true }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="商品マスタから選択"
                  options={products.map((product) => ({
                    value: product.productId,
                    label: productOptionLabel(product)
                  }))}
                  onChange={(value) => applyProduct(products.find((product) => product.productId === value))}
                />
              </Form.Item>
              <Form.Item label="商品タイプ" name="category" rules={[{ required: true }]}><Input disabled /></Form.Item>
              <Form.Item label="商品名" name="productName" rules={[{ required: true }]}><Input disabled /></Form.Item>
              <Form.Item label="仕様テンプレート" name="specTemplateId">
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="顧客と商品から自動選択"
                  options={specTemplates.map((template) => ({
                    value: template.specTemplateId,
                    label: `${template.templateName} / ${template.customerName} / ${template.productName}`
                  }))}
                />
              </Form.Item>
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
              <Form.Item label="顧客担当" name="customerContactId">
                <Select
                  allowClear
                  disabled={!selectedCustomerId}
                  showSearch
                  notFoundContent={selectedCustomerId ? 'この顧客の担当者は未登録です' : '先に顧客を選択してください'}
                  optionFilterProp="label"
                  options={contactsForCustomer.map((contact) => ({ value: contact.contactId, label: `${contact.customerName} / ${contact.contactName}` }))}
                  onChange={(value) => applyContact(contactsForCustomer.find((contact) => contact.contactId === value))}
                />
              </Form.Item>
              <Form.Item label="顧客名" name="customerName" rules={[{ required: true }]}><Input /></Form.Item>
              <Form.Item label="郵便番号" name="postalCode"><Input disabled /></Form.Item>
              <Form.Item label="顧客担当名" name="contactName"><Input disabled /></Form.Item>
              <Form.Item label="所属部門" name="contactDepartment"><Input disabled /></Form.Item>
              <Form.Item label="役職" name="contactPosition"><Input disabled /></Form.Item>
              <Form.Item label="メール" name="email"><Input disabled /></Form.Item>
              <Form.Item label="電話番号" name="tel"><Input disabled /></Form.Item>
              <Form.Item label="住所" name="address"><Input disabled /></Form.Item>
            </div>
          </Card>
          <Card className="qf-card" title="数量・納期">
            <div className="three-column">
              <Form.Item
                label="数量候補"
                name="qtyCandidates"
                required
                rules={[
                  { required: true, message: '数量候補を1件以上入力してください' },
                  {
                    validator: async (_, value) => {
                      if (normalizeQuantityCandidates(value).length > 0) return;
                      throw new Error('数量候補を1件以上入力してください');
                    }
                  }
                ]}
              >
                <Select mode="tags" placeholder="数量を入力（3件推奨）" />
              </Form.Item>
              <Form.Item label="柄数" name="styleCount" rules={[{ required: true, message: '柄数を入力してください' }]}>
                <InputNumber min={1} precision={0} style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item label="希望納期" name="deliveryRange"><RangePicker style={{ width: '100%' }} /></Form.Item>
              <Form.Item label="初回回答期限" name="answerDue"><DatePicker style={{ width: '100%' }} /></Form.Item>
            </div>
          </Card>
          <Button type="primary" htmlType="submit">見積概算へ進む</Button>
        </div>
      </Form>
      <Modal
        title="顧客・顧客担当を追加"
        open={customerOpen}
        onCancel={() => setCustomerOpen(false)}
        onOk={() => customerForm.submit()}
        destroyOnHidden
      >
        <Form
          form={customerForm}
          layout="vertical"
          initialValues={{
            billing: { paymentType: '掛け' },
            contacts: [{ isDefaultContact: true, status: 'ACTIVE' }],
            addresses: [{ isDefaultDelivery: true, status: 'ACTIVE' }]
          }}
          onFinish={async (values) => {
            const customer = await platformClient.createCustomer(values);
            await loadMasters();
            applyCustomer(customer);
            setCustomerOpen(false);
            customerForm.resetFields();
          }}
        >
          <Form.Item label="顧客名" name="customerName" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="顧客コード" name="customerCode"><Input placeholder="未入力の場合は自動採番" /></Form.Item>
          <Form.Item label="得意先略称" name="customerShortName"><Input placeholder="未入力の場合は得意先名を使用" /></Form.Item>
          <Form.Item label="支払条件" name={['billing', 'paymentTerms']}><Input /></Form.Item>
          <Form.List name="contacts">
            {(fields) => fields.map((field) => (
              <div key={field.key}>
                <Form.Item label="顧客担当" name={[field.name, 'contactName']} rules={[{ required: true }]}><Input /></Form.Item>
                <Form.Item label="顧客担当所属部門" name={[field.name, 'department']}><Input /></Form.Item>
                <Form.Item label="役職" name={[field.name, 'positionName']}><Input /></Form.Item>
                <Form.Item label="メール" name={[field.name, 'email']}><Input /></Form.Item>
                <Form.Item label="電話" name={[field.name, 'phone']}><Input /></Form.Item>
              </div>
            ))}
          </Form.List>
          <Form.List name="addresses">
            {(fields) => fields.map((field) => (
              <div key={field.key}>
                <Form.Item label="住所名" name={[field.name, 'addressName']}><Input /></Form.Item>
                <Form.Item label="郵便番号" name={[field.name, 'postalCode']}><Input /></Form.Item>
                <Form.Item label="住所" name={[field.name, 'address']} rules={[{ required: true }]}><Input /></Form.Item>
              </div>
            ))}
          </Form.List>
        </Form>
      </Modal>
    </div>
  );
}
