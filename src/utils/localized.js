export function localized(translations, lang, key = 'name') {
  const t = translations || {};
  return (t[lang] && t[lang][key]) || (t.en && t.en[key]) || '';
}

const sortKey = (c) => [c.sortOrder, (c.translations.en && c.translations.en.name) || ''];
const compare = (a, b) => {
  const [ao, an] = sortKey(a);
  const [bo, bn] = sortKey(b);
  return ao - bo || an.localeCompare(bn);
};

export function buildCategoryTree(categories) {
  const byId = new Map(categories.map((c) => [c.id, { ...c, children: [] }]));
  const roots = [];
  for (const node of byId.values()) {
    const parent = node.parentId && byId.get(node.parentId);
    if (parent) parent.children.push(node);
    else roots.push(node);
  }
  const sortDeep = (nodes) => {
    nodes.sort(compare);
    nodes.forEach((n) => sortDeep(n.children));
  };
  sortDeep(roots);
  return roots;
}

export function flattenTree(tree, depth = 0) {
  return tree.flatMap((node) => [
    { category: node, depth },
    ...flattenTree(node.children, depth + 1),
  ]);
}

export function descendantIds(tree, id) {
  const find = (nodes) => {
    for (const n of nodes) {
      if (n.id === id) return n;
      const inner = find(n.children);
      if (inner) return inner;
    }
    return null;
  };
  const start = find(tree);
  const out = new Set();
  const walk = (n) =>
    n.children.forEach((c) => {
      out.add(c.id);
      walk(c);
    });
  if (start) walk(start);
  return out;
}

export function categoryOptions(categories, lang, excludeId) {
  const tree = buildCategoryTree(categories);
  const blocked = excludeId ? new Set([excludeId, ...descendantIds(tree, excludeId)]) : new Set();
  return flattenTree(tree)
    .filter(({ category }) => !blocked.has(category.id))
    .map(({ category, depth }) => ({
      value: category.id,
      label: `${'– '.repeat(depth)}${localized(category.translations, lang)}`,
    }));
}
