import { computed, ref } from 'vue';
import { TEACHING_GROUPS } from '@classroomstack/catalog';
import { t, tx } from './i18n.js';

export const fold = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// The launcher, builder and dock offer exactly the same catalogue. Accept
// unaccented input and English tool names even on a French board.
export function useToolFilter() {
  const query = ref('');
  const category = ref('');
  const groups = computed(() => {
    const terms = fold(query.value).split(' ');
    return TEACHING_GROUPS.filter(g => !category.value || g.id === category.value)
      .map(g => ({ ...g, tools: g.tools.filter(tool => {
        if (!terms[0]) return true;
        const words = fold([tool.name, tx(tool.name), tx(tool.description), t('toolbox.' + tool.type)].join(' '));
        return terms.every(term => words.includes(term));
      }) })).filter(g => g.tools.length);
  });
  function reset() { query.value = ''; category.value = ''; }
  return { query, category, groups, reset };
}
