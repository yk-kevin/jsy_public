import type { GridTemplate, PlatformCustomer, PlatformProduct, PlatformSpecTemplate } from '@tcp/api-client';
import { Button, Drawer, Form, Input, InputNumber, Popconfirm, Select, Space, Switch, Table, Tag, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { platformClient } from '../../services/platformClient';

function productLabel(product: PlatformProduct) {
  return [product.productCode, product.productName, product.productCategory].filter(Boolean).join(' / ');
}

export function SpecTemplateMasterPage() {
  const [templates, setTemplates] = useState<PlatformSpecTemplate[]>([]);
  const [customers, setCustomers] = useState<PlatformCustomer[]>([]);
  const [products, setProducts] = useState<PlatformProduct[]>([]);
  const [gridTemplates, setGridTemplates] = useState<GridTemplate[]>([]);
  const [editing, setEditing] = useState<PlatformSpecTemplate>();
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();

  async function load() {
    const [templateRows, customerRows, productRows, gridTemplateRows] = await Promise.all([
      platformClient.listSpecTemplates(),
      platformClient.listCustomers(),
      platformClient.listProducts(),
      platformClient.listCostGridTemplates()
    ]);
    setTemplates(templateRows);
    setCustomers(customerRows);
    setProducts(productRows.filter((product) => product.status === 'ACTIVE'));
    setGridTemplates(gridTemplateRows);
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '仕様テンプレート取得に失敗しました'));
  }, []);

  const customerOptions = useMemo(
    () => customers.map((customer) => ({ value: customer.customerId, label: customer.customerName })),
    [customers]
  );
  const productOptions = useMemo(
    () => products.map((product) => ({ value: product.productId, label: productLabel(product) })),
    [products]
  );
  const gridTemplateOptions = useMemo(
    () => gridTemplates.map((template) => ({ value: template.templateVersionId, label: `${template.templateName} / ${template.versionNo}` })),
    [gridTemplates]
  );

  function openCreate() {
    setEditing(undefined);
    form.resetFields();
    form.setFieldsValue({ status: 'ACTIVE', customCartonLabelRequired: false, sortOrder: 10 });
    setOpen(true);
  }

  function openEdit(template: PlatformSpecTemplate) {
    setEditing(template);
    form.setFieldsValue(template);
    setOpen(true);
  }

  function closeDrawer() {
    setOpen(false);
    setEditing(undefined);
    form.resetFields();
  }

  return (
    <div className="page">
      <PageHeader
        title="仕様テンプレート"
        breadcrumb={['SalesOne', 'マスタ管理', '仕様テンプレート']}
        actions={<Button type="primary" onClick={openCreate}>新規作成</Button>}
      />
      <Table
        rowKey="specTemplateId"
        className="qf-card"
        columns={[
          { title: 'テンプレートコード', dataIndex: 'templateCode', width: 180 },
          { title: 'テンプレート名', dataIndex: 'templateName', width: 220 },
          { title: '顧客', dataIndex: 'customerName', width: 180 },
          { title: '商品', dataIndex: 'productName', width: 220 },
          { title: '原価計算テンプレート', dataIndex: 'costGridTemplateName', width: 220, render: (value?: string) => value ?? '-' },
          { title: '状態', dataIndex: 'status', width: 110, render: (status: string) => <Tag color={status === 'ACTIVE' ? 'green' : 'default'}>{status}</Tag> },
          {
            title: 'アクション',
            fixed: 'right' as const,
            width: 180,
            render: (_: unknown, record: PlatformSpecTemplate) => (
              <Space>
                <Button onClick={() => openEdit(record)}>編集</Button>
                <Popconfirm
                  title="仕様テンプレートを停止しますか?"
                  okText="停止"
                  cancelText="キャンセル"
                  onConfirm={async () => {
                    try {
                      await platformClient.deleteSpecTemplate(record.specTemplateId);
                      message.success('仕様テンプレートを停止しました');
                      await load();
                    } catch (caught) {
                      message.error(caught instanceof Error ? caught.message : '仕様テンプレート停止に失敗しました');
                    }
                  }}
                >
                  <Button danger>停止</Button>
                </Popconfirm>
              </Space>
            )
          }
        ]}
        dataSource={templates}
        scroll={{ x: 1280 }}
      />
      <Drawer title={editing ? '仕様テンプレート編集' : '仕様テンプレート作成'} open={open} onClose={closeDrawer} size="large">
        <Form
          form={form}
          layout="vertical"
          onFinish={async (values) => {
            try {
              if (editing) {
                await platformClient.updateSpecTemplate(editing.specTemplateId, values);
              } else {
                await platformClient.createSpecTemplate(values);
              }
              message.success('仕様テンプレートを保存しました');
              closeDrawer();
              await load();
            } catch (caught) {
              message.error(caught instanceof Error ? caught.message : '仕様テンプレート保存に失敗しました');
            }
          }}
        >
          <div className="two-form-column">
            <Form.Item label="テンプレートコード" name="templateCode" rules={[{ required: true }]}><Input /></Form.Item>
            <Form.Item label="テンプレート名" name="templateName" rules={[{ required: true }]}><Input /></Form.Item>
            <Form.Item label="顧客" name="customerId" rules={[{ required: true }]}><Select showSearch optionFilterProp="label" options={customerOptions} /></Form.Item>
            <Form.Item label="商品" name="productId" rules={[{ required: true }]}><Select showSearch optionFilterProp="label" options={productOptions} /></Form.Item>
            <Form.Item label="原価計算テンプレート" name="costGridTemplateVersionId"><Select allowClear showSearch optionFilterProp="label" options={gridTemplateOptions} /></Form.Item>
            <Form.Item label="表示順" name="sortOrder"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
            <Form.Item label="サイズ仕様" name="sizeSpec"><Input /></Form.Item>
            <Form.Item label="材質" name="material"><Input /></Form.Item>
            <Form.Item label="印刷方式" name="printMethod"><Input /></Form.Item>
            <Form.Item label="梱包仕様" name="packingMethod"><Input /></Form.Item>
            <Form.Item label="支給資材メモ" name="suppliedMaterials"><Input.TextArea rows={2} /></Form.Item>
            <Form.Item label="生産注意事項" name="manufacturingNotes"><Input.TextArea rows={2} /></Form.Item>
            <Form.Item label="仕様備考" name="finalSpecNote"><Input.TextArea rows={2} /></Form.Item>
            <Form.Item label="ラベルタイトル" name="labelTitle"><Input /></Form.Item>
            <Form.Item label="生産連絡備考" name="productionNote"><Input.TextArea rows={2} /></Form.Item>
            <Form.Item label="納品書備考" name="deliveryNote"><Input.TextArea rows={2} /></Form.Item>
            <Form.Item label="納品先補足" name="deliveryAddressText"><Input.TextArea rows={2} /></Form.Item>
            <Form.Item label="納品書種別" name="deliveryNoteType"><Select allowClear options={[{ value: 'TEMPORARY', label: '仮納品書' }, { value: 'FINAL', label: '正式納品書' }]} /></Form.Item>
            <Form.Item label="個別カートンラベル" name="customCartonLabelRequired" valuePropName="checked"><Switch /></Form.Item>
            <Form.Item label="梱包指示" name="packingInstruction"><Input.TextArea rows={2} /></Form.Item>
            <Form.Item label="種別詳細" name="typeDetailText"><Input.TextArea rows={2} /></Form.Item>
            <Form.Item label="状態" name="status"><Select options={[{ value: 'ACTIVE', label: 'ACTIVE' }, { value: 'ARCHIVED', label: 'ARCHIVED' }]} /></Form.Item>
          </div>
          <Button type="primary" htmlType="submit">保存</Button>
        </Form>
      </Drawer>
    </div>
  );
}
