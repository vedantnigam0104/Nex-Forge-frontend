import type { ClassValue } from './classValue';

export const cn = (...classes: ClassValue[]): string =>
  classes
    .flat()
    .filter((c): c is string => typeof c === 'string' && c.length > 0)
    .join(' ');
