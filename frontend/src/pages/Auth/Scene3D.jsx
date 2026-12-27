import './scene3d.css';

const FACES = ['front', 'back', 'right', 'left', 'top', 'bottom'];

// name, width, height, depth
const SHAPES = [
  ['item book-a', 96, 130, 24],
  ['item book-b', 84, 112, 20],
  ['item book-c', 110, 22, 80],
  ['crate', 230, 110, 150],
  ['wheel wheel-l', 34, 34, 172],
  ['wheel wheel-r', 34, 34, 172],
];

function Box({ name, width, height, depth }) {
  const size = { '--w': `${width}px`, '--h': `${height}px`, '--d': `${depth}px` };
  return (
    <div className={`box ${name}`} style={size}>
      {FACES.map((face) => <i key={face} className={face} />)}
    </div>
  );
}

export function Scene3D() {
  return (
    <div className="stage" aria-hidden="true">
      <div className="scene">
        {SHAPES.map(([name, width, height, depth]) => (
          <Box key={name} name={name} width={width} height={height} depth={depth} />
        ))}
        <div className="shadow" />
      </div>
    </div>
  );
}
