import type {
  PlatformFactory,
  PlatformMaterial,
  PlatformPart,
  PlatformPartMaterialOption,
  PlatformPrintSpec,
  PlatformProcess,
  PlatformSizeOption,
  PlatformSupplierPrice
} from '@tcp/api-client';
import { Button, Drawer, Form, Input, InputNumber, Select, Table, Tag, message } from 'antd';
import { useEffect, useState } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { platformClient } from '../../services/platformClient';

export function SupplierPriceMasterPage() {
  const [open, setOpen] = useState(false);
  const [prices, setPrices] = useState<PlatformSupplierPrice[]>([]);
  const [suppliers, setSuppliers] = useState<PlatformFactory[]>([]);
  const [parts, setParts] = useState<PlatformPart[]>([]);
  const [materials, setMaterials] = useState<PlatformMaterial[]>([]);
  const [sizeOptions, setSizeOptions] = useState<PlatformSizeOption[]>([]);
  const [printSpecs, setPrintSpecs] = useState<PlatformPrintSpec[]>([]);
  const [processes, setProcesses] = useState<PlatformProcess[]>([]);
  const [partMaterialOptions, setPartMaterialOptions] = useState<PlatformPartMaterialOption[]>([]);
  const [form] = Form.useForm();

  async function load() {
    const [priceRows, supplierRows, partRows, materialRows, sizeRows, printRows, processRows, optionRows] = await Promise.all([
      platformClient.listSupplierPrices(),
      platformClient.listFactories(),
      platformClient.listParts(),
      platformClient.listMaterials(),
      platformClient.listSizeOptions(),
      platformClient.listPrintSpecs(),
      platformClient.listProcesses(),
      platformClient.listPartMaterialOptions()
    ]);
    setPrices(priceRows);
    setSuppliers(supplierRows.filter((item) => item.status === 'ACTIVE'));
    setParts(partRows);
    setMaterials(materialRows);
    setSizeOptions(sizeRows);
    setPrintSpecs(printRows);
    setProcesses(processRows);
    setPartMaterialOptions(optionRows.filter((item) => item.status === 'ACTIVE'));
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '単価取得に失敗しました'));
  }, []);

  return (
    <div className="page">
      <PageHeader
        title="供应商単価"
        breadcrumb={['SalesOne', 'マスタ管理', '供应商単価']}
        actions={<Button type="primary" onClick={() => setOpen(true)}>単価追加</Button>}
      />
      <Table
        rowKey="supplierPriceId"
        className="qf-card"
        columns={[
          { title: '供应商', dataIndex: 'supplierName' },
          { title: '部件×材料', dataIndex: 'optionCode', render: (value?: string) => value ?? '—' },
          { title: '部材', dataIndex: 'partName', render: (value?: string) => value ?? '—' },
          { title: '材料', dataIndex: 'materialName', render: (value?: string) => value ?? '—' },
          { title: '尺寸', dataIndex: 'sizeText', render: (value?: string) => value ?? '—' },
          { title: '印刷色', dataIndex: 'printSpecText', render: (value?: string) => value ?? '—' },
          { title: '加工', dataIndex: 'processName', render: (value?: string) => value ?? '—' },
          { title: '単位', dataIndex: 'unit' },
          { title: '単価', dataIndex: 'unitPrice', align: 'right', render: (value: number) => Number(value ?? 0).toLocaleString() },
          { title: '通貨', dataIndex: 'currency' },
          { title: '有効開始', dataIndex: 'validFrom', render: (value?: string) => value ?? '—' },
          { title: '有効終了', dataIndex: 'validTo', render: (value?: string) => value ?? '—' },
          { title: '状態', dataIndex: 'status', render: (status: string) => <Tag color={status === 'ACTIVE' ? 'green' : 'default'}>{status}</Tag> }
        ]}
        dataSource={prices}
      />
      <Drawer title="供应商単価" open={open} onClose={() => setOpen(false)} size="large">
        <Form
          form={form}
          layout="vertical"
          initialValues={{ unit: 'pcs', currency: 'JPY', status: 'ACTIVE' }}
          onFinish={async (values) => {
            await platformClient.createSupplierPrice(values);
            message.success('単価を保存しました');
            setOpen(false);
            form.resetFields();
            await load();
          }}
        >
          <Form.Item label="供应商" name="supplierId" rules={[{ required: true }]}>
            <Select showSearch optionFilterProp="label" options={suppliers.map((item) => ({ value: item.factoryId, label: item.factoryName }))} />
          </Form.Item>
          <Form.Item label="部件×材料组合" name="partMaterialOptionId">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              options={partMaterialOptions.map((item) => ({ value: item.optionId, label: `${item.partName} / ${item.materialName}` }))}
              onChange={(value) => {
                const option = partMaterialOptions.find((item) => item.optionId === value);
                form.setFieldsValue({
                  partId: option?.partId,
                  materialId: option?.materialId,
                  sizeOptionId: option?.defaultSizeOptionId,
                  printSpecId: option?.defaultPrintSpecId
                });
              }}
            />
          </Form.Item>
          <Form.Item label="部材" name="partId"><Select allowClear showSearch optionFilterProp="label" options={parts.map((item) => ({ value: item.partId, label: item.partName }))} /></Form.Item>
          <Form.Item label="材料" name="materialId"><Select allowClear showSearch optionFilterProp="label" options={materials.map((item) => ({ value: item.materialId, label: item.materialName }))} /></Form.Item>
          <Form.Item label="尺寸" name="sizeOptionId"><Select allowClear showSearch optionFilterProp="label" options={sizeOptions.map((item) => ({ value: item.sizeOptionId, label: item.sizeText }))} /></Form.Item>
          <Form.Item label="印刷色" name="printSpecId"><Select allowClear showSearch optionFilterProp="label" options={printSpecs.map((item) => ({ value: item.printSpecId, label: item.printSpecText }))} /></Form.Item>
          <Form.Item label="加工" name="processId"><Select allowClear showSearch optionFilterProp="label" options={processes.map((item) => ({ value: item.processId, label: item.processName }))} /></Form.Item>
          <Form.Item label="単位" name="unit"><Input /></Form.Item>
          <Form.Item label="通貨" name="currency"><Input /></Form.Item>
          <Form.Item label="単価" name="unitPrice" rules={[{ required: true }]}><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
          <Form.Item label="有効開始" name="validFrom"><Input placeholder="YYYY-MM-DD" /></Form.Item>
          <Form.Item label="有効終了" name="validTo"><Input placeholder="YYYY-MM-DD" /></Form.Item>
          <Form.Item label="状態" name="status"><Select options={[{ value: 'ACTIVE' }, { value: 'INACTIVE' }]} /></Form.Item>
          <Form.Item label="备注" name="remark"><Input.TextArea rows={3} /></Form.Item>
          <Button type="primary" htmlType="submit">保存</Button>
        </Form>
      </Drawer>
    </div>
  );
}
