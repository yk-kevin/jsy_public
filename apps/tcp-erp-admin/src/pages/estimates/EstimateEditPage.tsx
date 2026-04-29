import { SaveOutlined } from '@ant-design/icons';
import type { PlatformCustomer, PlatformCustomerContact, PlatformProductType } from '@tcp/api-client';
import { Button, Card, Form, Input, InputNumber, Select, Space, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/PageHeader';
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

export function EstimateEditPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [caseId, setCaseId] = useState<number>();
  const [customers, setCustomers] = useState<PlatformCustomer[]>([]);
  const [contacts, setContacts] = useState<PlatformCustomerContact[]>([]);
  const [productTypes, setProductTypes] = useState<PlatformProductType[]>([]);

  async function load() {
    const [caseRecord, customerRows, contactRows, typeRows] = await Promise.all([
      platformClient.getCaseByNo(id),
      platformClient.listCustomers(),
      platformClient.listCustomerContacts(),
      platformClient.listProductTypes()
    ]);
    setCaseId(caseRecord.caseId);
    setCustomers(customerRows);
    setContacts(contactRows);
    setProductTypes(typeRows.filter((item) => item.status === 'ACTIVE'));
    form.setFieldsValue({
      caseNo: caseRecord.caseNo,
      customerId: caseRecord.customerId,
      customerName: caseRecord.customerName,
      customerContactId: caseRecord.customerContactId,
      productName: caseRecord.productName,
      productCategory: caseRecord.productCategory,
      expectedQuantity: caseRecord.expectedQuantity,
      expectedQuantityCandidates: caseRecord.expectedQuantityCandidates?.map(String),
      styleCount: caseRecord.styleCount,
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
  const contactsForCustomer = useMemo(
    () => contacts.filter((contact) => !selectedCustomerId || contact.customerId === selectedCustomerId),
    [contacts, selectedCustomerId]
  );

  return (
    <div className="page">
      <PageHeader
        title="案件更新"
        breadcrumb={['SalesOne', '見積案件', '案件更新']}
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
              salesUserId: values.salesUserId,
              productName: values.productName,
              productCategory: values.productCategory,
              expectedQuantity: values.expectedQuantity ?? quantityCandidates[0],
              expectedQuantityCandidates: quantityCandidates,
              styleCount: values.styleCount,
              expectedDeliveryDate: values.expectedDeliveryEndDate,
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
                <Form.Item label="商品タイプ" name="productCategory" rules={[{ required: true }]}>
                  <Select options={productTypes.map((item) => ({ value: item.productTypeName, label: item.productTypeName }))} />
                </Form.Item>
                <Form.Item label="商品名" name="productName" rules={[{ required: true }]}><Input /></Form.Item>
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
                <Form.Item label="営業グループ" name="salesGroup"><Input /></Form.Item>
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
