import logoSvg from '../assets/logo.svg?raw';
import { useCountUp } from '../motion.js';
import ElementFilter from './ElementFilter.jsx';
import './TopBar.css';

export default function TopBar({ characters, tallies, elements, onToggleElement }) {
  // 角色数、贺图数、邮件数：数字加说明一组，各组之间只留空白
  const stats = [
    [characters.length, '位角色'],
    [tallies.art, '张官方生日贺图'],
    [tallies.mail, '封生日邮件'],
  ];

  return (
    <header className="topbar">
      <div className="brand">
        {/* 标题是 scripts/build_logo.py 画好的矢量图，这里原样放进页面 */}
        <h1 className="logo" dangerouslySetInnerHTML={{ __html: logoSvg }} />
        <div className="brand-text">
          <p className="tagline">每一位角色，都值得被记住</p>
          <p className="stats">
            {stats.map(([value, label]) => (
              <Stat key={label} value={value} label={label} />
            ))}
          </p>
        </div>
      </div>
      <ElementFilter selected={elements} onToggle={onToggleElement} />
    </header>
  );
}

/** 一组统计。数字进场时从 0 数上去，读屏软件直接读到最终结果。数字按最终的位数留宽，数的过程中后面的说明不动。 */
function Stat({ value, label }) {
  const shown = useCountUp(value);
  return (
    <span className="stat">
      <b style={{ '--digits': String(value).length }}>
        <span aria-hidden="true">{shown}</span>
        <span className="sr-only">{value}</span>
      </b>
      <small>{label}</small>
    </span>
  );
}
