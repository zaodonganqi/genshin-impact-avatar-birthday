import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import './styles/base.css';

// 页面数据由 index.html 里的普通脚本 public/data.js 先行挂到 window 上
const data = window.BIRTHDAY_DATA;
const root = createRoot(document.getElementById('root'));

if (data?.characters?.length) {
  root.render(
    <ErrorBoundary>
      <App data={data} />
    </ErrorBoundary>,
  );
} else {
  root.render(<p className="fatal">页面数据没有加载出来。先运行 pnpm data 生成 public/data.js。</p>);
}
