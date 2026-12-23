// Presentation helpers shared by views.

export const typeClass = (type) => `type-${type.toLowerCase()}`;

export const formatCost = (cost) => (Number.isFinite(cost) ? cost.toLocaleString() : "Not shown");

export const plural = (count, singular, pluralForm = `${singular}s`) => `${count} ${count === 1 ? singular : pluralForm}`;
