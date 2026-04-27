import { Steps } from 'antd';

type WorkflowStepsProps = {
  current: number;
  items: string[];
};

export function WorkflowSteps({ current, items }: WorkflowStepsProps) {
  return <Steps current={current} size="small" items={items.map((title) => ({ title }))} />;
}
