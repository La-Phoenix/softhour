/** Customer-facing stock wording. Exact counts only when low, so the shop never shows its whole inventory. */
export const LOW_STOCK_MAX = 5;
export const stockTag = (stock: number) => (stock <= 0 ? "Sold out" : stock === 1 ? "Last one" : stock <= LOW_STOCK_MAX ? "Low stock" : null);
export const stockNote = (stock: number) =>
  stock <= 0 ? "Sold out. Thrift pieces are often one of a kind." : stock === 1 ? "Only one left" : stock <= LOW_STOCK_MAX ? `Only ${stock} left` : "In stock";
