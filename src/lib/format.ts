const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const brlCompact = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});
const integer = new Intl.NumberFormat("pt-BR");
const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });
const date = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
const monthShort = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" });
const monthLong = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });

export const formatCurrency = (cents: number) => brl.format(cents / 100);
export const formatCurrencyCompact = (cents: number) => brlCompact.format(cents / 100);
export const formatNumber = (value: number) => integer.format(value);
export const formatPercent = (ratio: number) => percent.format(ratio);
export const formatDate = (value: Date | string) => date.format(new Date(value));
export const formatMonthShort = (value: Date | string) => monthShort.format(new Date(value)).replace(".", "");
export const formatMonthLong = (value: Date | string) => {
  const text = monthLong.format(new Date(value));
  return text.charAt(0).toUpperCase() + text.slice(1);
};
