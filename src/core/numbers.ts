export const MAX_NUMBER = 9999;
export const OPERATION_PATTERN = /^[+\-x/]\d+$/;

export const clampNumber = (n: number): number =>
  Math.min(MAX_NUMBER, Math.max(0, Math.floor(n)));

export function applyOperation(value: number, op: string): number {
  if (!OPERATION_PATTERN.test(op)) throw new Error(`Operasi tidak dikenal: ${op}`);
  const amount = Number(op.slice(1));
  switch (op[0]) {
    case '+':
      return clampNumber(value + amount);
    case '-':
      return clampNumber(value - amount);
    case 'x':
      return clampNumber(value * amount);
    default:
      if (amount === 0) throw new Error(`Pembagian dengan 0: ${op}`);
      return clampNumber(value / amount);
  }
}

const SYMBOLS: Record<string, string> = { '+': '+', '-': '−', x: '×', '/': '÷' };

export const formatOperation = (op: string): string => `${SYMBOLS[op[0] ?? ''] ?? ''}${op.slice(1)}`;
