/** Shared colour tokens and the score -> colour rule used across charts. */
export const HEX = {
  teal:   '#2DD4BF',
  amber:  '#F59E0B',
  rose:   '#F43F5E',
  brand:  '#6366F1',
  muted:  '#4C5780',
  green:  '#34D399',
  green2: '#34D399',
};

export const toneFor = (score, req) => {
  if (score === null || score === undefined) return 'muted';
  if (req === undefined) return score >= 75 ? 'teal' : score >= 55 ? 'amber' : 'rose';
  return score >= req ? 'teal' : req - score <= 15 ? 'amber' : 'rose';
};
