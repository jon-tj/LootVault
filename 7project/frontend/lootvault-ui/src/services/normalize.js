import { imageSrc } from "../services/images";
import { CATEGORY_NAMES } from "../admin/shared";

export const normalize = (p) => ({
		id: p.Id ?? p.id,
		name: p.Name ?? p.name,
		description: p.Description ?? p.description,
		price: p.Price ?? p.price,
		discountedPrice: p.DiscountedPrice ?? p.campaignPrice ?? p.discountedPrice ?? null,
        imageUrl: p.ImageUrl ?? p.imageUrl,
        imagePreview: imageSrc(p.ImageUrl ?? p.imageUrl),
        category: String(p.Category ?? p.category ?? ""),
        categoryId: p.Category ?? p.category ?? null,
        _categoryId: String(p.Category ?? p.category ?? ""),
        categoryName: p.CategoryName ?? p.categoryName ?? null,
        _categoryName: CATEGORY_NAMES[p.Category ?? p.category] || "Unknown",
});