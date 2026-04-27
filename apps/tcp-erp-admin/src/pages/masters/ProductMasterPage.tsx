import type { PlatformProduct } from '@tcp/api-client';
import { Button, Drawer, Form, Input, Select, Table, message } from 'antd';
import { useEffect, useState } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { platformClient } from '../../services/platformClient';

export function ProductMasterPage() {
  const [open, setOpen] = useState(false);
  const [products, setProducts] = useState<PlatformProduct[]>([]);
  const [form] = Form.useForm();

  async function load() {
    setProducts(await platformClient.listProducts());
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '商品取得に失敗しました'));
  }, []);

  const columns = [
    { title: '商品コード', dataIndex: 'productCode' },
    { title: '商品カテゴリ', dataIndex: 'productCategory' },
    { title: '商品名', dataIndex: 'productName' },
    { title: 'サイズ', dataIndex: 'sizeText' },
    { title: '材質', dataIndex: 'material' },
    { title: '印刷方式', dataIndex: 'printMethod' },
    { title: '加工方式', dataIndex: 'processMethod' },
    { title: 'デフォルト生産経路', dataIndex: 'defaultProductionRoute' },
    { title: '操作', render: () => <Button onClick={() => setOpen(true)}>編集</Button> }
  ];
  return (
    <div className="page">
      <PageHeader title="商品・仕様マスタ" breadcrumb={['QuoteFlow', 'マスタ管理', '商品・仕様マスタ']} actions={<Button type="primary" onClick={() => setOpen(true)}>新規作成</Button>} />
      <Table rowKey="productId" className="qf-card" columns={columns} dataSource={products} />
      <Drawer title="商品・仕様" open={open} onClose={() => setOpen(false)} size="large">
        <Form
          form={form}
          layout="vertical"
          onFinish={async (values) => {
            await platformClient.createProduct(values);
            message.success('商品を保存しました');
            setOpen(false);
            form.resetFields();
            await load();
          }}
        >
          <Form.Item label="商品コード" name="productCode"><Input /></Form.Item>
          <Form.Item label="商品カテゴリ" name="productCategory"><Input /></Form.Item>
          <Form.Item label="商品名" name="productName" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="サイズ" name="sizeText"><Input /></Form.Item>
          <Form.Item label="材質" name="material"><Input /></Form.Item>
          <Form.Item label="印刷方式" name="printMethod"><Select options={[{ value: 'オフセット' }, { value: 'オンデマンド' }]} /></Form.Item>
          <Form.Item label="加工方式" name="processMethod"><Input /></Form.Item>
          <Form.Item label="デフォルト生産経路" name="defaultProductionRoute"><Select options={[{ value: '自社工場' }, { value: '外包工場' }, { value: '海外工場' }]} /></Form.Item>
          <Button type="primary" htmlType="submit">保存</Button>
        </Form>
      </Drawer>
    </div>
  );
}
