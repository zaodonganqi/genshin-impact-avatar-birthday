/** 页面顶部那份 SVG 里定义的菱形图标，颜色跟随文字色，也可以单独指定 */
export default function Gem({ color }) {
  return (
    <svg className="gem" aria-hidden="true" style={color ? { color } : undefined}>
      <use href="#i-gem" />
    </svg>
  );
}
