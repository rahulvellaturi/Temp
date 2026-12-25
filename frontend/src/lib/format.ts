export const money = (amount = 0) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);

export const day = (value?: string) =>
  value ? new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A';

export const fileSize = (bytes: number) => {
  if (!bytes) return '0 Bytes';
  const step = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${parseFloat((bytes / 1024 ** step).toFixed(2))} ${['Bytes', 'KB', 'MB', 'GB'][step]}`;
};

/** ADJUSTER_ASSIGNED -> Adjuster Assigned */
export const label = (value = '') =>
  value.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export type Option = [value: string, text: string];
export const options = (values: readonly string[]): Option[] => values.map((v) => [v, label(v)]);

export const US_STATES: Option[] = (
  'AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ ' +
  'NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'
)
  .split(' ')
  .map((s) => [s, s]);
