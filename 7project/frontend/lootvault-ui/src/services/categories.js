export const ProductCategory = {
  Unknown: 0,
  Games: 1,
  Accessories: 2,
  Consoles: 3,
  Merch: 4,
  Buffs: 5,
};

// Convert object into array of {id, label} for dropdown
export const categoryOptions = Object.entries(ProductCategory)
  .map(([label, id]) => ({ id, label }));