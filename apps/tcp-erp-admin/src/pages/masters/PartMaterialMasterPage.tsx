import type { PlatformFactory, PlatformMaterial, PlatformPart, PlatformPartMaterialOption, PlatformPrintSpec, PlatformProcess, PlatformSizeOption } from '@tcp/api-client';
import { Button, Drawer, Form, Input, InputNumber, Select, Space, Switch, Table, Tabs, Tag, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { platformClient } from '../../services/platformClient';

type DrawerKind = 'part' | 'material' | 'process' | 'size' | 'print' | 'option';

export function PartMaterialMasterPage() {
  const [parts, setParts] = useState<PlatformPart[]>([]);
  const [materials, setMaterials] = useState<PlatformMaterial[]>([]);
  const [processes, setProcesses] = useState<PlatformProcess[]>([]);
  const [processors, setProcessors] = useState<PlatformFactory[]>([]);
  const [sizeOptions, setSizeOptions] = useState<PlatformSizeOption[]>([]);
  const [printSpecs, setPrintSpecs] = useState<PlatformPrintSpec[]>([]);
  const [partMaterialOptions, setPartMaterialOptions] = useState<PlatformPartMaterialOption[]>([]);
  const [drawerKind, setDrawerKind] = useState<DrawerKind>();
  const [form] = Form.useForm();

  async function load() {
    const [partRows, materialRows, processRows, processorRows, sizeRows, printRows, optionRows] = await Promise.all([
      platformClient.listParts(),
      platformClient.listMaterials(),
      platformClient.listProcesses(),
      platformClient.listFactories(),
      platformClient.listSizeOptions(),
      platformClient.listPrintSpecs(),
      platformClient.listPartMaterialOptions()
    ]);
    setParts(partRows);
    setMaterials(materialRows);
    setProcesses(processRows);
    setProcessors(processorRows.filter((processor) => processor.status === 'ACTIVE'));
    setSizeOptions(sizeRows);
    setPrintSpecs(printRows);
    setPartMaterialOptions(optionRows);
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : 'マスタ取得に失敗しました'));
  }, []);

  const partOptions = useMemo(() => parts.map((part) => ({ value: part.partId, label: part.partName })), [parts]);
  const materialOptions = useMemo(() => materials.map((material) => ({ value: material.materialId, label: material.materialName })), [materials]);
  const processOptions = useMemo(() => processes.map((process) => ({ value: process.processId, label: process.processName })), [processes]);
  const processorOptions = useMemo(() => processors.map((processor) => ({ value: processor.factoryId, label: processor.factoryName })), [processors]);
  const sizeSelectOptions = useMemo(() => sizeOptions.map((size) => ({ value: size.sizeOptionId, label: size.sizeText })), [sizeOptions]);
  const printSelectOptions = useMemo(() => printSpecs.map((print) => ({ value: print.printSpecId, label: print.printSpecText })), [printSpecs]);

  function openDrawer(kind: DrawerKind) {
    form.resetFields();
    form.setFieldsValue({
      status: 'ACTIVE',
      requiresSize: true,
      requiresPrint: false,
      requiresProcess: false
    });
    setDrawerKind(kind);
  }

  async function submit(values: Record<string, unknown>) {
    if (!drawerKind) return;
    if (drawerKind === 'part') {
      await platformClient.createPart(values as Partial<PlatformPart> & { partName: string });
    }
    if (drawerKind === 'material') {
      await platformClient.createMaterial(values as Partial<PlatformMaterial> & { materialName: string });
    }
    if (drawerKind === 'process') {
      await platformClient.createProcess(values as Partial<PlatformProcess> & { processName: string });
    }
    if (drawerKind === 'size') {
      await platformClient.createSizeOption(values as Partial<PlatformSizeOption> & { sizeText: string });
    }
    if (drawerKind === 'print') {
      await platformClient.createPrintSpec(values as Partial<PlatformPrintSpec> & { printSpecText: string });
    }
    if (drawerKind === 'option') {
      await platformClient.createPartMaterialOption(values as Partial<PlatformPartMaterialOption> & {
        partId: number;
        materialId: number;
        sizeOptionIds?: number[];
        printSpecIds?: number[];
        processIds?: number[];
        processorIds?: number[];
      });
    }
    message.success('保存しました');
    setDrawerKind(undefined);
    form.resetFields();
    await load();
  }

  return (
    <div className="page">
      <PageHeader title="部材・材料" breadcrumb={['SalesOne', 'マスタ管理', '部材・材料']} />
      <Tabs
        items={[
          {
            key: 'options',
            label: `部材・材料组合 (${partMaterialOptions.length})`,
            children: (
              <Table
                rowKey="optionId"
                className="qf-card"
                columns={[
                  { title: 'コード', dataIndex: 'optionCode', width: 170 },
                  { title: '部材', dataIndex: 'partName', width: 110 },
                  { title: '材料', dataIndex: 'materialName', width: 220 },
                  { title: 'サイズ', dataIndex: 'sizeOptions', render: (items: PlatformSizeOption[]) => <Space wrap>{items.map((item) => <Tag key={item.sizeOptionId}>{item.sizeText}</Tag>)}</Space> },
                  { title: '印刷色', dataIndex: 'printOptions', render: (items: PlatformPrintSpec[]) => <Space wrap>{items.map((item) => <Tag key={item.printSpecId}>{item.printSpecText}</Tag>)}</Space> },
                  { title: '加工', dataIndex: 'processOptions', render: (items: PlatformProcess[]) => <Space wrap>{items.map((item) => <Tag key={item.processId}>{item.processName}</Tag>)}</Space> },
                  {
                    title: '加工方',
                    dataIndex: 'processorOptions',
                    render: (items: PlatformPartMaterialOption['processorOptions']) => (
                      <Space wrap>
                        {items.map((item) => (
                          <Tag key={item.optionProcessorId}>
                            {item.processorName}
                            {item.unitPrice === undefined ? '' : ` / ${Number(item.unitPrice).toLocaleString()}`}
                          </Tag>
                        ))}
                      </Space>
                    )
                  },
                  { title: '発注数量ルール', dataIndex: 'defaultOrderQtyFormula', width: 150 },
                  { title: '状態', dataIndex: 'status', width: 90, render: (status: string) => <Tag color={status === 'ACTIVE' ? 'green' : 'default'}>{status}</Tag> }
                ]}
                dataSource={partMaterialOptions}
                scroll={{ x: 1200 }}
                title={() => <Button type="primary" onClick={() => openDrawer('option')}>组合追加</Button>}
              />
            )
          },
          {
            key: 'parts',
            label: `部材 (${parts.length})`,
            children: (
              <Table
                rowKey="partId"
                className="qf-card"
                columns={[
                  { title: 'コード', dataIndex: 'partCode' },
                  { title: '部材名', dataIndex: 'partName' },
                  { title: '親部材', dataIndex: 'parentPartId', render: (value?: number) => parts.find((item) => item.partId === value)?.partName ?? '—' },
                  { title: '順序', dataIndex: 'sortOrder' },
                  { title: '状態', dataIndex: 'status', render: (status: string) => <Tag color={status === 'ACTIVE' ? 'green' : 'default'}>{status}</Tag> }
                ]}
                dataSource={parts}
                title={() => <Button type="primary" onClick={() => openDrawer('part')}>部材追加</Button>}
              />
            )
          },
          {
            key: 'materials',
            label: `材料 (${materials.length})`,
            children: (
              <Table
                rowKey="materialId"
                className="qf-card"
                columns={[
                  { title: 'コード', dataIndex: 'materialCode' },
                  { title: '材料名', dataIndex: 'materialName' },
                  { title: 'カテゴリ', dataIndex: 'materialCategory' },
                  { title: '親材料', dataIndex: 'parentMaterialId', render: (value?: number) => materials.find((item) => item.materialId === value)?.materialName ?? '—' },
                  { title: '単位', dataIndex: 'defaultUnit' },
                  { title: '順序', dataIndex: 'sortOrder' }
                ]}
                dataSource={materials}
                title={() => <Button type="primary" onClick={() => openDrawer('material')}>材料追加</Button>}
              />
            )
          },
          {
            key: 'sizes',
            label: `サイズ (${sizeOptions.length})`,
            children: (
              <Table
                rowKey="sizeOptionId"
                className="qf-card"
                columns={[
                  { title: 'コード', dataIndex: 'sizeCode' },
                  { title: 'サイズ', dataIndex: 'sizeText' },
                  { title: 'タテ', dataIndex: 'verticalMm' },
                  { title: 'ヨコ', dataIndex: 'horizontalMm' },
                  { title: '高', dataIndex: 'heightMm' },
                  { title: '状態', dataIndex: 'status', render: (status: string) => <Tag color={status === 'ACTIVE' ? 'green' : 'default'}>{status}</Tag> }
                ]}
                dataSource={sizeOptions}
                title={() => <Button type="primary" onClick={() => openDrawer('size')}>サイズ追加</Button>}
              />
            )
          },
          {
            key: 'prints',
            label: `印刷色 (${printSpecs.length})`,
            children: (
              <Table
                rowKey="printSpecId"
                className="qf-card"
                columns={[
                  { title: 'コード', dataIndex: 'printSpecCode' },
                  { title: '印刷色', dataIndex: 'printSpecText' },
                  { title: '表面', dataIndex: 'frontColor' },
                  { title: '裏面', dataIndex: 'backColor' },
                  { title: '状態', dataIndex: 'status', render: (status: string) => <Tag color={status === 'ACTIVE' ? 'green' : 'default'}>{status}</Tag> }
                ]}
                dataSource={printSpecs}
                title={() => <Button type="primary" onClick={() => openDrawer('print')}>印刷色追加</Button>}
              />
            )
          },
          {
            key: 'processes',
            label: `加工 (${processes.length})`,
            children: (
              <Table
                rowKey="processId"
                className="qf-card"
                columns={[
                  { title: 'コード', dataIndex: 'processCode' },
                  { title: '加工名', dataIndex: 'processName' },
                  { title: 'カテゴリ', dataIndex: 'processCategory' },
                  { title: '単位', dataIndex: 'defaultUnit' },
                  { title: '状態', dataIndex: 'status', render: (status: string) => <Tag color={status === 'ACTIVE' ? 'green' : 'default'}>{status}</Tag> }
                ]}
                dataSource={processes}
                title={() => <Button type="primary" onClick={() => openDrawer('process')}>加工追加</Button>}
              />
            )
          }
        ]}
      />
      <Drawer
        title={
          drawerKind === 'part'
            ? '部材追加'
            : drawerKind === 'material'
              ? '材料追加'
              : drawerKind === 'process'
                ? '加工追加'
                : drawerKind === 'size'
                  ? 'サイズ追加'
                  : drawerKind === 'print'
                    ? '印刷色追加'
                    : '部材・材料组合追加'
        }
        open={Boolean(drawerKind)}
        onClose={() => setDrawerKind(undefined)}
        width={drawerKind === 'option' ? 560 : 420}
      >
        <Form form={form} layout="vertical" onFinish={(values) => void submit(values)}>
          {drawerKind === 'part' ? (
            <>
              <Form.Item label="部材コード" name="partCode"><Input /></Form.Item>
              <Form.Item label="部材名" name="partName" rules={[{ required: true }]}><Input /></Form.Item>
              <Form.Item label="親部材" name="parentPartId"><Select allowClear options={partOptions} /></Form.Item>
              <Form.Item label="順序" name="sortOrder"><InputNumber min={1} style={{ width: '100%' }} /></Form.Item>
            </>
          ) : null}
          {drawerKind === 'material' ? (
            <>
              <Form.Item label="材料コード" name="materialCode"><Input /></Form.Item>
              <Form.Item label="材料名" name="materialName" rules={[{ required: true }]}><Input /></Form.Item>
              <Form.Item label="カテゴリ" name="materialCategory"><Input /></Form.Item>
              <Form.Item label="親材料" name="parentMaterialId"><Select allowClear options={materialOptions} /></Form.Item>
              <Form.Item label="単位" name="defaultUnit"><Input /></Form.Item>
              <Form.Item label="順序" name="sortOrder"><InputNumber min={1} style={{ width: '100%' }} /></Form.Item>
            </>
          ) : null}
          {drawerKind === 'size' ? (
            <>
              <Form.Item label="サイズコード" name="sizeCode"><Input /></Form.Item>
              <Form.Item label="サイズ" name="sizeText" rules={[{ required: true }]}><Input placeholder="200×120" /></Form.Item>
              <Form.Item label="タテ(mm)" name="verticalMm"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
              <Form.Item label="ヨコ(mm)" name="horizontalMm"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
              <Form.Item label="高(mm)" name="heightMm"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
            </>
          ) : null}
          {drawerKind === 'print' ? (
            <>
              <Form.Item label="印刷色コード" name="printSpecCode"><Input /></Form.Item>
              <Form.Item label="印刷色" name="printSpecText" rules={[{ required: true }]}><Input placeholder="スミ1C / 0C" /></Form.Item>
              <Form.Item label="表面" name="frontColor"><Input /></Form.Item>
              <Form.Item label="裏面" name="backColor"><Input /></Form.Item>
            </>
          ) : null}
          {drawerKind === 'process' ? (
            <>
              <Form.Item label="加工コード" name="processCode"><Input /></Form.Item>
              <Form.Item label="加工名" name="processName" rules={[{ required: true }]}><Input /></Form.Item>
              <Form.Item label="カテゴリ" name="processCategory"><Input /></Form.Item>
              <Form.Item label="単位" name="defaultUnit"><Input /></Form.Item>
            </>
          ) : null}
          {drawerKind === 'option' ? (
            <>
              <Form.Item label="组合コード" name="optionCode"><Input /></Form.Item>
              <Form.Item label="部材" name="partId" rules={[{ required: true }]}><Select showSearch optionFilterProp="label" options={partOptions} /></Form.Item>
              <Form.Item label="材料" name="materialId" rules={[{ required: true }]}><Select showSearch optionFilterProp="label" options={materialOptions} /></Form.Item>
              <Form.Item label="可选サイズ" name="sizeOptionIds"><Select mode="multiple" allowClear showSearch optionFilterProp="label" options={sizeSelectOptions} /></Form.Item>
              <Form.Item label="默认サイズ" name="defaultSizeOptionId"><Select allowClear showSearch optionFilterProp="label" options={sizeSelectOptions} /></Form.Item>
              <Form.Item label="可选印刷色" name="printSpecIds"><Select mode="multiple" allowClear showSearch optionFilterProp="label" options={printSelectOptions} /></Form.Item>
              <Form.Item label="默认印刷色" name="defaultPrintSpecId"><Select allowClear showSearch optionFilterProp="label" options={printSelectOptions} /></Form.Item>
              <Form.Item label="可选加工" name="processIds"><Select mode="multiple" allowClear showSearch optionFilterProp="label" options={processOptions} /></Form.Item>
              <Form.Item label="可选加工方" name="processorIds"><Select mode="multiple" allowClear showSearch optionFilterProp="label" options={processorOptions} /></Form.Item>
              <Form.Item label="默认单位" name="defaultUnit"><Input /></Form.Item>
              <Form.Item label="発注数量ルール" name="defaultOrderQtyFormula"><Input placeholder="订购数量+500" /></Form.Item>
              <Form.Item label="サイズ选择" name="requiresSize" valuePropName="checked"><Switch /></Form.Item>
              <Form.Item label="印刷色选择" name="requiresPrint" valuePropName="checked"><Switch /></Form.Item>
              <Form.Item label="加工选择" name="requiresProcess" valuePropName="checked"><Switch /></Form.Item>
            </>
          ) : null}
          <Form.Item label="状態" name="status"><Select options={[{ value: 'ACTIVE' }, { value: 'INACTIVE' }]} /></Form.Item>
          <Form.Item label="备注" name="remark"><Input.TextArea rows={3} /></Form.Item>
          <Button type="primary" htmlType="submit">保存</Button>
        </Form>
      </Drawer>
    </div>
  );
}
