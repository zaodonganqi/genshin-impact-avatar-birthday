import { ELEMENT_COLOR, ELEMENTS } from '../constants.js';
import Gem from './Gem.jsx';

/** 元素筛选：可以多选，没选时显示全部角色 */
export default function ElementFilter({ selected, onToggle }) {
  return (
    <div className="filters" role="group" aria-label="按元素筛选">
      <span className="label">元素</span>
      {ELEMENTS.map((name) => (
        <button
          key={name}
          type="button"
          className="pill"
          aria-pressed={selected.has(name)}
          aria-label={`筛选${name}元素角色`}
          onClick={() => onToggle(name)}
        >
          <Gem color={ELEMENT_COLOR[name]} />
          {name}
        </button>
      ))}
    </div>
  );
}
