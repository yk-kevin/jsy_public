import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import 'antd/dist/reset.css';
import './styles/theme.css';
import { enableTemporaryChineseUi } from './dev/temporaryChineseUi';

enableTemporaryChineseUi();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
