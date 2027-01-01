const colors = ["#6ca68a", "#b4c9a5", "#d6a86b", "#879ac0", "#c18d9d"];

export function localDate(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function donutGradient(values: number[], total: number): string {
  if (total <= 0) return "#e5e7eb";
  let start = 0;
  const stops = values.map((value, i) => {
    const end = start + (value / total) * 100;
    const stop = `${colors[i % colors.length]} ${start}% ${end}%`;
    start = end;
    return stop;
  });
  return `conic-gradient(${stops.join(", ")})`;
}