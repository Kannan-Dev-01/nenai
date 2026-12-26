export const DAY_MS = 86_400_000;

export const pad = (n: number) => String(n).padStart(2, '0');

/** Local-date key, not UTC — toISOString() would roll over at the wrong hour. */
export const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const startOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

export const parseKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** 510 -> "8:30 am" */
export const fmt = (mins: number) => {
  const m = ((mins % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${pad(m % 60)} ${h < 12 ? 'am' : 'pm'}`;
};

/** Same, without the suffix — for dense lists where the column already reads as time. */
export const fmtShort = (mins: number) => fmt(mins).replace(/ [ap]m$/, '');

/** 480 -> "8", 510 -> "8:30" */
export const fmtTight = (mins: number) => {
  const m = ((mins % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const hh = h % 12 === 0 ? 12 : h % 12;
  return m % 60 === 0 ? `${hh}` : `${hh}:${pad(m % 60)}`;
};

export const nowMins = () => {
  const n = new Date();
  return n.getHours() * 60 + n.getMinutes();
};

export const bandOf = (mins: number) => (mins < 720 ? 'Morning' : mins < 1020 ? 'Afternoon' : 'Evening');
