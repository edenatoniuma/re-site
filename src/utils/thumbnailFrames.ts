const columns = 42;
const rows = 14;

function blankGrid() {
  return Array.from({ length: rows }, () => Array<string>(columns).fill(' '));
}

function toText(grid: string[][]) {
  return grid.map((row) => row.join('')).join('\n');
}

// Rotate the torus samples, keeping the nearest surface in each character cell.
function donut(time: number) {
  const grid = blankGrid();
  const depth = new Float32Array(columns * rows);
  const shades = '.,-~:;=!*#$@';
  const tilt = 0.65 + time * 0.8;
  const turn = time * 0.32;
  const cosA = Math.cos(tilt), sinA = Math.sin(tilt);
  const cosB = Math.cos(turn), sinB = Math.sin(turn);

  for (let tube = 0; tube < 2 * Math.PI; tube += 0.16) {
    const ring = 2 + Math.cos(tube);
    const height = Math.sin(tube);
    for (let angle = 0; angle < 2 * Math.PI; angle += 0.07) {
      const c = Math.cos(angle), s = Math.sin(angle);
      const z = 1 / (5 + ring * s * sinA + height * cosA);
      const yTilt = ring * s * cosA - height * sinA;
      const x = Math.round((columns - 1) / 2 + 20 * z * (ring * c * cosB - yTilt * sinB));
      const y = Math.round((rows - 1) / 2 + 9 * z * (ring * c * sinB + yTilt * cosB));
      const cell = y * columns + x;
      if (x < 0 || x >= columns || y < 0 || y >= rows || z <= depth[cell]) continue;

      depth[cell] = z;
      const normal = Math.cos(tube);
      const light = (height * sinA - s * normal * cosA) * cosB
        - s * normal * sinA - height * cosA - c * normal * sinB;
      grid[y][x] = shades[Math.max(0, Math.floor(8 * light))];
    }
  }
  return toText(grid);
}

function lissajous(time: number) {
  const grid = blankGrid();
  const phase = 0.6 + time * 0.7;
  for (let angle = 0; angle < 2 * Math.PI; angle += 0.018) {
    const x = Math.round(20.5 + 18 * Math.sin(3 * angle + phase));
    const y = Math.round(6.5 + 5.5 * Math.sin(2 * angle));
    grid[y][x] = '*';
  }
  grid[7][Math.round(20.5 + 18 * Math.sin(phase))] = '@';
  return toText(grid);
}

function spectrum(time: number) {
  const grid = blankGrid();
  for (let bar = 0; bar < columns / 2; bar++) {
    const height = Math.max(1, Math.round(6 + 4 * Math.sin(time * 1.2 + bar * 0.55)
      + 3 * Math.sin(time * 2.1 + bar * 1.3)));
    for (let level = 1; level <= height; level++) {
      let glyph = '+';
      if (level === height) glyph = '*';
      else if (level <= 2) glyph = '=';
      else if (level <= 5) glyph = '#';
      grid[rows - level][bar * 2] = glyph;
    }
  }
  return toText(grid);
}

function rain(time: number) {
  const grid = blankGrid();
  for (let x = 0; x < columns; x++) {
    const offset = Math.floor(100 * Math.sin(x * 13.7));
    const head = Math.floor(time * (4 + x % 4)) + offset;
    const length = 3 + Math.abs(offset % 5);
    for (let trail = 0; trail < length; trail++) {
      const y = ((head - trail) % rows + rows) % rows;
      grid[y][x] = trail === 0 ? '#' : '.:*'[(trail + x) % 3];
    }
  }
  return toText(grid);
}

export const thumbnailFrames = { pipeline: donut, release: lissajous, trace: spectrum, tenant: rain };
