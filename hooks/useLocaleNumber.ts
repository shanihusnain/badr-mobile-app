import { useTranslation } from "react-i18next";

const NUMERIC_STRING = /^-?\d+(?:\.\d+)?$/;

/**
 * App-wide rule: never show more than 1 decimal place.
 * 11.9166666 → "11.9", 12.0 → "12", 3 → "3". Non-numeric strings
 * (labels, ranges, "--") pass through untouched.
 */
function toDisplayNumber(num: number | string): string {
  if (typeof num === "number") {
    if (!Number.isFinite(num)) return String(num);
    if (Number.isInteger(num)) return String(num);
    return String(Math.round(num * 10) / 10);
  }
  const trimmed = num.trim();
  if (NUMERIC_STRING.test(trimmed) && trimmed.includes(".")) {
    return String(Math.round(Number(trimmed) * 10) / 10);
  }
  return num;
}

export function useLocaleNumber() {
  const { i18n } = useTranslation();

  const formatNumber = (num: number | string) => {
    const text = toDisplayNumber(num);
    const isArabic = i18n.language && i18n.language.startsWith("ar");
    if (!isArabic) return text;
    const arabicDigits = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
    return text.replace(/[0-9]/g, (w) => arabicDigits[+w]);
  };

  return formatNumber;
}
