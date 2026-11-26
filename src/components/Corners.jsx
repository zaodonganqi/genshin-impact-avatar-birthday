/** 金边框四角的回纹 */
export default function Corners() {
  return ['tl', 'tr', 'bl', 'br'].map((position) => (
    <svg key={position} className={`corner corner--${position}`} aria-hidden="true">
      <use href="#i-corner" />
    </svg>
  ));
}
