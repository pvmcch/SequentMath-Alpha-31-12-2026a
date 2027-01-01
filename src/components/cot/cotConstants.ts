import type { CoTSection, CoTStatusTag } from '../../types';

export const COT_SECTIONS: Array<{
  id: CoTSection;
  label: string;
  shortLabel: string;
  placeholder: string;
}> = [
  {
    id: 'current_focus',
    label: 'Current Focus',
    shortLabel: 'Focus',
    placeholder: 'What specific lemma, step, or reduction is actively being tested…',
  },
  {
    id: 'what_holds',
    label: 'What Holds',
    shortLabel: 'Holds',
    placeholder: 'Steps, special cases, or bounds that appear solid…',
  },
  {
    id: 'dead_ends',
    label: 'Dead Ends',
    shortLabel: 'Dead Ends',
    placeholder: 'Approaches that failed and why (to avoid repeating)…',
  },
  {
    id: 'open_bottleneck',
    label: 'Open Bottleneck',
    shortLabel: 'Bottleneck',
    placeholder: 'Exact obstruction, missing inequality, or formalization gap…',
  },
  {
    id: 'needs_from_team',
    label: 'Needs from Team',
    shortLabel: 'Team Needs',
    placeholder: 'Specific checks, citations, or Lean lemmas requested from others…',
  },
];

export const COT_TAG_META: Record<
  CoTStatusTag,
  { label: string; bracket: string; pillClass: string }
> = {
  SOLID: {
    label: 'SOLID',
    bracket: '[SOLID]',
    pillClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  DEAD_END: {
    label: 'DEAD END',
    bracket: '[DEAD END]',
    pillClass: 'bg-rose-50 text-rose-800 border-rose-200',
  },
  NEEDS_CHECK: {
    label: 'NEEDS CHECK',
    bracket: '[NEEDS CHECK]',
    pillClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  DISPUTED: {
    label: 'DISPUTED',
    bracket: '[DISPUTED]',
    pillClass: 'bg-violet-50 text-violet-800 border-violet-200',
  },
};

export const COT_TAG_LIST: CoTStatusTag[] = [
  'SOLID',
  'DEAD_END',
  'NEEDS_CHECK',
  'DISPUTED',
];

export function sectionLabel(section: CoTSection): string {
  return COT_SECTIONS.find((s) => s.id === section)?.label ?? section;
}
