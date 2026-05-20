import { SaveOutlined } from '@ant-design/icons';
import type { PlatformCustomer, PlatformCustomerContact, PlatformProduct, PlatformSpecTemplate } from '@tcp/api-client';
import { Button, Card, Form, Input, InputNumber, Select, Space, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/PageHeader';
import { useDropdownOptions } from '../../hooks/useDropdownOptions';
import { platformClient } from '../../services/platformClient';

function normalizeQuantities(values: unknown, fallback?: number) {
  const quantities = (Array.isArray(values) ? values : [])
    .map((item) => Number(String(item).replace(/[,\s]/g, '')))
    .filter((quantity) => Number.isFinite(quantity) && quantity > 0)
    .map((quantity) => Math.trunc(quantity));
  if (!quantities.length && fallback) {
    quantities.push(Math.trunc(fallback));
  }
  return [...new Set(quantities)].sort((left, right) => left - right);
}

function productOptionLabel(product: PlatformProduct) {
  return [product.productCode, product.productName, product.productCategory].filter(Boolean).join(' / ');
}

export function EstimateEditPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [caseId, setCaseId] = useState<number>();
  const [customers, setCustomers] = useState<PlatformCustomer[]>([]);
  const [contacts, setContacts] = useState<PlatformCustomerContact[]>([]);
  const [products, setProducts] = useState<PlatformProduct[]>([]);
  const [specTemplates, setSpecTemplates] = useState<PlatformSpecTemplate[]>([]);
  const { options: salesGroupOptions } = useDropdownOptions('sales.group');

  async function load() {
    const [caseRecord, customerRows, contactRows, productRows, specTemplateRows] = await Promise.all([
      platformClient.getCaseByNo(id),
      platformClient.listCustomers(),
      platformClient.listCustomerContacts(),
      platformClient.listProducts(),
      platformClient.listSpecTemplates()
    ]);
    const activeProducts = (Array.isArray(productRows) ? productRows : []).filter((item) => item.status === 'ACTIVE');
    const matchedProduct = caseRecord.productId
      ? activeProducts.find((product) => product.productId === caseRecord.productId)
      : activeProducts.find(
      (product) =>
        product.productName === caseRecord.productName &&
        (!caseRecord.productCategory || product.productCategory === caseRecord.productCategory)
    );
    setCaseId(caseRecord.caseId);
    setCustomers(Array.isArray(customerRows) ? customerRows : []);
    setContacts(Array.isArray(contactRows) ? contactRows : []);
    setProducts(activeProducts);
    setSpecTemplates((Array.isArray(specTemplateRows) ? specTemplateRows : []).filter((item) => item.status === 'ACTIVE'));
    form.setFieldsValue({
      caseNo: caseRecord.caseNo,
      customerId: caseRecord.customerId,
      customerName: caseRecord.customerName,
      customerContactId: caseRecord.customerContactId,
      productId: matchedProduct?.productId,
      specTemplateId: caseRecord.specTemplateId,
      productName: caseRecord.productName,
      productCategory: caseRecord.productCategory,
      expectedQuantity: caseRecord.expectedQuantity,
      expectedQuantityCandidates: caseRecord.expectedQuantityCandidates?.map(String),
      styleCount: caseRecord.styleCount,
      expectedDeliveryDate: caseRecord.expectedDeliveryDate,
      expectedDeliveryStartDate: caseRecord.expectedDeliveryStartDate,
      expectedDeliveryEndDate: caseRecord.expectedDeliveryEndDate,
      salesGroup: caseRecord.salesGroup
    });
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '案件取得に失敗しました'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const selectedCustomerId = Form.useWatch('customerId', form);
  const selectedProductId = Form.useWatch('productId', form);
  const contactsForCustomer = useMemo(
    () => contacts.filter((contact) => !selectedCustomerId || contact.customerId === selectedCustomerId),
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

  function applyProduct(product?: PlatformProduct) {
    form.setFieldsValue({
      productId: product?.productId,
      productName: product?.productName,
      productCategory: product?.productCategory
    });
  }

  return (
    <div className="page">
      <PageHeader
        title="案件更新"
        breadcrumb={['SalesOne', '見積案件管理', '案件更新']}
        actions={
          <Space>
            <Button onClick={() => navigate(`/estimates/${encodeURIComponent(id)}/calculation`)}>概算へ戻る</Button>
            <Button type="primary" icon={<SaveOutlined />} onClick={() => form.submit()}>保存</Button>
          </Space>
        }
      />
      <Form
        form={form}
        layout="vertical"
        onFinish={async (values) => {
          if (!caseId) return;
          try {
            const quantityCandidates = normalizeQuantities(values.expectedQuantityCandidates, values.expectedQuantity);
            const updated = await platformClient.updateCase(caseId, {
              caseNo: values.caseNo,
              customerId: values.customerId,
              customerName: values.customerName,
              customerContactId: values.customerContactId,
              productId: values.productId,
              specTemplateId: values.specTemplateId,
              salesUserId: values.salesUserId,
              productName: values.productName,
              productCategory: values.productCategory,
              expectedQuantity: values.expectedQuantity ?? quantityCandidates[0],
              expectedQuantityCandidates: quantityCandidates,
              styleCount: values.styleCount,
              expectedDeliveryDate: values.expectedDeliveryDate,
              expectedDeliveryStartDate: values.expectedDeliveryStartDate,
              expectedDeliveryEndDate: values.expectedDeliveryEndDate,
              salesGroup: values.salesGroup,
              remark: values.remark
            });
            message.success('案件を保存しました');
            navigate(`/estimates/${encodeURIComponent(updated.caseNo)}/calculation`);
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
                <Form.Item label="商品" name="productId">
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
                <Form.Item label="商品タイプ" name="productCategory" rules={[{ required: true }]}><Input disabled /></Form.Item>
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
            <Card className="qf-card" title="顧客情報">
              <div className="three-column">
                <Form.Item label="顧客" name="customerId" rules={[{ required: true }]}>
                  <Select
                    showSearch
                    optionFilterProp="label"
                    options={customers.map((customer) => ({ value: customer.customerId, label: customer.customerName }))}
                    onChange={(value) => {
                      const customer = customers.find((item) => item.customerId === value);
                      form.setFieldsValue({ customerName: customer?.customerName });
                    }}
                  />
                </Form.Item>
                <Form.Item label="顧客担当" name="customerContactId">
                  <Select
                    allowClear
                    showSearch
                    optionFilterProp="label"
                    options={contactsForCustomer.map((contact) => ({ value: contact.contactId, label: `${contact.customerName} / ${contact.contactName}` }))}
                  />
                </Form.Item>
                <Form.Item label="顧客名" name="customerName" rules={[{ required: true }]}><Input /></Form.Item>
              </div>
            </Card>
            <Card className="qf-card" title="数量・納期">
              <div className="three-column">
                <Form.Item label="初期数量" name="expectedQuantity"><InputNumber min={1} style={{ width: '100%' }} /></Form.Item>
                <Form.Item label="数量候補" name="expectedQuantityCandidates"><Select mode="tags" /></Form.Item>
                <Form.Item label="柄数" name="styleCount"><InputNumber min={1} style={{ width: '100%' }} /></Form.Item>
                <Form.Item label="納期開始" name="expectedDeliveryStartDate"><Input placeholder="YYYY-MM-DD" /></Form.Item>
                <Form.Item label="納期終了" name="expectedDeliveryEndDate"><Input placeholder="YYYY-MM-DD" /></Form.Item>
                <Form.Item label="初回回答期限" name="expectedDeliveryDate"><Input placeholder="YYYY-MM-DD" /></Form.Item>
                <Form.Item label="営業グループ" name="salesGroup"><Select allowClear options={salesGroupOptions} /></Form.Item>
              </div>
            </Card>
          </div>
          <div className="page">
            <Card className="qf-card" title="更新メモ">
              <Form.Item name="remark"><Input.TextArea rows={8} /></Form.Item>
              <Button type="primary" htmlType="submit">保存</Button>
            </Card>
          </div>
        </div>
      </Form>
    </div>
  );
}
