import { Timeline } from 'antd';

type BusinessTimelineProps = {
  items: Array<{
    actor: string;
    time: string;
    action: string;
    color?: string;
  }>;
};

export function BusinessTimeline({ items }: BusinessTimelineProps) {
  return (
    <Timeline
      items={items.map((item) => ({
        color: item.color ?? 'blue',
        content: (
          <span>
            <strong>{item.actor}</strong> / {item.time} / {item.action}
          </span>
        )
      }))}
    />
  );
}
