import type { Designer } from './types';

export function getDesignerName(designer: Pick<Designer, 'firstName' | 'lastName'>): string {
  return `${designer.firstName} ${designer.lastName}`.trim();
}
