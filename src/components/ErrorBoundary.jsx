import { Component } from 'react';

/**
 * 渲染出错时的兜底。没有它，React 遇到未捕获的渲染错误会把整个页面卸掉，只剩一片空白；
 * 这里改为在页面上说明出了什么错，并给一个重新加载的入口。
 */
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div className="fatal" role="alert">
        <p>页面显示时出了错：{error.message}</p>
        <button type="button" className="pill" onClick={() => window.location.reload()}>
          重新加载
        </button>
      </div>
    );
  }
}
