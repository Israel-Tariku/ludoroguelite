export function Token({ cx, cy, color, canMove, onClick }) {
  return (
    <circle
      cx={cx}
      cy={cy}
      r={9}
      fill={color}
      stroke={canMove ? '#000' : '#fff'}
      strokeWidth={canMove ? 3 : 1}
      style={{ cursor: canMove ? 'pointer' : 'default' }}
      onClick={canMove ? onClick : undefined}
    />
  );
}