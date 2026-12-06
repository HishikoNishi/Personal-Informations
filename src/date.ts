import type { Language } from "./i18n";

function parseDateOnly(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

export function ageFromBirthDate(value: string, today = new Date()): number | null {
  const birthDate = parseDateOnly(value);
  if (!birthDate) return null;
  const todayUtc = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
  if (birthDate > todayUtc) return null;

  let age = todayUtc.getUTCFullYear() - birthDate.getUTCFullYear();
  if (todayUtc.getUTCMonth() < birthDate.getUTCMonth() ||
    (todayUtc.getUTCMonth() === birthDate.getUTCMonth() && todayUtc.getUTCDate() < birthDate.getUTCDate())) age -= 1;
  return age;
}

export function formatBirthDate(value: string, language: Language): string {
  const date = parseDateOnly(value);
  if (!date) return "";
  return new Intl.DateTimeFormat(language === "vi" ? "vi-VN" : "en-GB", {
    day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC",
  }).format(date);
}

export function todayDateInputValue(today = new Date()): string {
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}
