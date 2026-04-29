import { ConfigProvider } from 'antd';
import jaJP from 'antd/locale/ja_JP';
import zhCN from 'antd/locale/zh_CN';
import { shouldUseTemporaryChineseUi } from './dev/temporaryChineseUi';
import { AppRoutes } from './routes';

export function App() {
  return (
    <ConfigProvider
      locale={shouldUseTemporaryChineseUi() ? zhCN : jaJP}
      theme={{
        token: {
          colorPrimary: '#2563EB',
          colorText: '#172033',
          colorTextSecondary: '#667085',
          colorBgLayout: '#F7F8FA',
          borderRadius: 8,
          fontFamily:
            'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
        },
        components: {
          Card: {
            borderRadiusLG: 12
          },
          Layout: {
            headerBg: '#FFFFFF',
            siderBg: '#FFFFFF'
          },
          Menu: {
            itemBorderRadius: 8
          }
        }
      }}
    >
      <AppRoutes />
    </ConfigProvider>
  );
}
