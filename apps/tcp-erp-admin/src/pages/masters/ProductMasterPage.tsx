import type { PlatformProduct, PlatformProductType } from '@tcp/api-client';
import { Button, Drawer, Form, Input, InputNumber, Popconfirm, Select, Space, Table, Tag, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { useDropdownOptions } from '../../hooks/useDropdownOptions';
import { platformClient } from '../../services/platformClient';

export function ProductMasterPage() {
  const [open, setOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<PlatformProduct>();
  const [products, setProducts] = useState<PlatformProduct[]>([]);
  const [types, setTypes] = useState<PlatformProductType[]>([]);
  const [form] = Form.useForm();
  const { options: statusOptions } = useDropdownOptions('common.status');
  const { options: packingOptions } = useDropdownOptions('sales.packingType');

  async function load() {
    const [loadedProducts, loadedTypes] = await Promise.all([
      platformClient.listProducts(),
      platformClient.listProductTypes()
    ]);
    setProducts(loadedProducts);
    setTypes(loadedTypes);
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '商品マスタ取得に失敗しました'));
  }, []);

  const productTypeOptions = useMemo(
    () => types.map((type) => ({ value: type.productTypeName, label: type.productTypeName })),
    [types]
  );

  function openCreate() {
    setEditingProduct(undefined);
    form.resetFields();
    form.setFieldsValue({ status: 'ACTIVE' });
    setOpen(true);
  }

  function openEdit(product: PlatformProduct) {
    setEditingProduct(product);
    form.setFieldsValue(product);
    setOpen(true);
  }

  function closeDrawer() {
    setOpen(false);
    setEditingProduct(undefined);
    form.resetFields();
  }

  return (
    <div className="page">
      <PageHeader title="商品マスタ" breadcrumb={['QuoteFlow', 'マスタ管理', '商品マスタ']} actions={<Button type="primary" onClick={openCreate}>新規作成</Button>} />
      <Table
        rowKey="productId"
        className="qf-card"
        columns={[
          { title: '商品コード', dataIndex: 'productCode' },
          { title: '商品名', dataIndex: 'productName' },
          { title: '商品名1', dataIndex: 'itemName1', render: (value?: string) => value ?? '-' },
          { title: '商品名2', dataIndex: 'itemName2', render: (value?: string) => value ?? '-' },
          { title: '商品タイプ', dataIndex: 'productCategory', render: (value?: string) => value ?? '-' },
          { title: '荷姿区分', dataIndex: 'defaultPackingType', render: (value?: string) => value ?? '-' },
          { title: '入数', dataIndex: 'qtyPerCase', render: (value?: number) => value ?? '-' },
          { title: '状態', dataIndex: 'status', render: (status: string) => <Tag color={status === 'ACTIVE' ? 'green' : 'default'}>{status}</Tag> },
          {
            title: 'アクション',
            fixed: 'right' as const,
            render: (_: unknown, record: PlatformProduct) => (
              <Space>
                <Button onClick={() => openEdit(record)}>編集</Button>
                <Popconfirm
                  title="商品を削除しますか?"
                  okText="削除"
                  cancelText="キャンセル"
                  onConfirm={async () => {
                    try {
                      await platformClient.deleteProduct(record.productId);
                      message.success('商品を削除しました');
                      await load();
                    } catch (caught) {
                      message.error(caught instanceof Error ? caught.message : '商品削除に失敗しました');
                    }
                  }}
                >
                  <Button danger>削除</Button>
                </Popconfirm>
              </Space>
            )
          }
        ]}
        dataSource={products}
        scroll={{ x: 1280 }}
      />
      <Drawer title={editingProduct ? '商品情報編集' : '商品情報'} open={open} onClose={closeDrawer} size="large">
        <Form
          form={form}
          layout="vertical"
          initialValues={{ status: 'ACTIVE' }}
          onFinish={async (values) => {
            if (editingProduct) {
              await platformClient.updateProduct(editingProduct.productId, values);
            } else {
              await platformClient.createProduct(values);
            }
            message.success('商品を保存しました');
            closeDrawer();
            await load();
          }}
        >
          <div className="two-form-column">
            <Form.Item label="商品コード" name="productCode"><Input /></Form.Item>
            <Form.Item label="商品名" name="productName" rules={[{ required: true }]}><Input /></Form.Item>
            <Form.Item label="商品タイプ" name="productCategory"><Select allowClear options={productTypeOptions} /></Form.Item>
            <Form.Item label="商品名1" name="itemName1"><Input /></Form.Item>
            <Form.Item label="商品名2" name="itemName2"><Input /></Form.Item>
            <Form.Item label="荷姿区分" name="defaultPackingType"><Select allowClear options={packingOptions} /></Form.Item>
            <Form.Item label="入数" name="qtyPerCase"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
            <Form.Item label="サイズ" name="sizeText"><Input /></Form.Item>
            <Form.Item label="材料" name="material"><Input /></Form.Item>
            <Form.Item label="印刷方式" name="printMethod"><Input /></Form.Item>
            <Form.Item label="加工先式" name="processMethod"><Input /></Form.Item>
            <Form.Item label="生産ルート" name="defaultProductionRoute"><Input /></Form.Item>
            <Form.Item label="状態" name="status"><Select options={statusOptions} /></Form.Item>
          </div>
          <Button type="primary" htmlType="submit">保存</Button>
        </Form>
      </Drawer>
    </div>
  );
}
