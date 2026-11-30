export function extractPHMobileDigits(raw: string | undefined | null): string {
  if (!raw) return '';
  let digits = raw.replace(/\D/g, '');

  if (digits.startsWith('63')) {
    digits = digits.slice(2);
  }

  if (digits.startsWith('0')) {
    digits = digits.slice(1);
  }

  return digits.slice(0, 10);
}

export function formatPHMobile(raw: string | undefined | null): string {
  if (!raw) return '';
  const digits = extractPHMobileDigits(raw);
  if (!digits) return '';

  if (digits.length <= 3) {
    return `+63 ${digits}`;
  } else if (digits.length <= 6) {
    return `+63 ${digits.slice(0, 3)} ${digits.slice(3)}`;
  } else {
    return `+63 ${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 10)}`;
  }
}

export function cleanPHMobile(raw: string | undefined | null): string {
  if (!raw) return '';
  const digits = extractPHMobileDigits(raw);
  if (!digits) return '';
  return `+63${digits}`;
}

export function isValidPHMobile(raw: string | undefined | null): boolean {
  if (!raw) return false;
  const digits = extractPHMobileDigits(raw);
  return digits.length === 10 && digits.startsWith('9');
}
