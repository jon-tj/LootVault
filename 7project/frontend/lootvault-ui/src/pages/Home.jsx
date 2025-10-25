// lootvault-ui/src/pages/Home.jsx
import { useCallback, useState, useEffect } from "react";
import ProductCard from "../components/ProductCard";
import { useSearchParams } from "react-router-dom";
import { SearchBar } from "../components/SearchBar";
import { productNameToUrl } from "../services/products";
import IconCard from "../components/IconCard";

const Home = () => {
	const [products, setProducts] = useState([]);
	const [categories, setCategories] = useState([]);

	const [searchParams, setSearchParams] = useSearchParams();
	const filter = searchParams.get("filter") || "";
	const nameQuery = searchParams.get("name") || "";
	const [searchTerm, setSearchTerm] = useState(nameQuery);

	useEffect(() => {
		document.title = searchTerm ? "Searching for: " + searchTerm : "LootVault";
	}, [searchTerm]);

	const loadResourcesFromDatabase = useCallback(async () => {
		try {
			const catRes = await fetch("/api/products/categories");
			setCategories(await catRes.json());
		} catch (error) {
			console.log("Error loading categories:", error);
		}

		try {
			const query = new URLSearchParams();
			if (filter) query.append("category", filter);
			if (nameQuery) query.append("name", nameQuery);

			const prodRes = await fetch(`/api/products?${query.toString()}`);
			setProducts(await prodRes.json());
		} catch (error) {
			console.log("Error loading products:", error);
		}
	}, [filter, nameQuery]);

	useEffect(() => {
		loadResourcesFromDatabase();
	}, [loadResourcesFromDatabase]);

	const handleSearch = (term) => {
		const newParams = {};
		if (filter) newParams.filter = filter;
		if (term.trim()) newParams.name = term.trim();
		setSearchParams(newParams);
	};

	const discountedProducts = products.filter((p) => p.discountedPrice != null && p.discountedPrice !== undefined);

	return (
		<section>
			<div style={{ margin: "auto", width: "fit-content", marginBottom: "2em" }}>
				<SearchBar placeholder="Search products..." value={searchTerm} onChange={setSearchTerm} onSearch={handleSearch} debouncedSearch={true} />
			</div>

			<div className="info">
				<h2>Categories</h2>
				{categories.length > 0 ? (
					<ul className="categories list">
						{categories
							.filter((c) => c.name !== "Unknown")
							.map((c, i) => (
								<IconCard key={i} title={c.name} selected={c.name === filter} icon={c.icon} href={c.name === filter ? "" : `/?filter=${c.name}${nameQuery ? `&name=${nameQuery}` : ""}`} />
							))}
					</ul>
				) : (
					<p className="fallback error">Could not find categories! :/ Please try again later.</p>
				)}
			</div>

			<div className="info">
				<h2>Campaigns</h2>
				{discountedProducts.length > 0 ? (
					<ul className="campaigns list">
						{discountedProducts.map((p) => (
							<ProductCard key={p.id} title={p.name} price={p.discountedPrice} priceBeforeCampaign={p.price} href={`/product/${productNameToUrl(p.name)}?source=discount`} description={p.description} img={`api/images/${p.imageUrl}.png`} />
						))}
					</ul>
				) : (
					<p className="fallback error">Oops! No campaigns match your search. 😥</p>
				)}
			</div>

			<div className="info">
				<h2>Products</h2>
				{products.length > 0 ? (
					<ul className="product list">
						{products.map((p) => {
							const isDiscounted = p.discountedPrice != null && p.discountedPrice !== undefined;
							const displayPrice = isDiscounted ? p.discountedPrice : p.price;
							const priceBefore = isDiscounted ? p.price : -1;

							return <ProductCard key={p.id} title={p.name} price={displayPrice} priceBeforeCampaign={priceBefore} href={`/product/${productNameToUrl(p.name)}`} description={p.description} img={`api/images/${p.imageUrl}.png`} />;
						})}
					</ul>
				) : (
					<p className="fallback error">Oops! No products match your search. 😥</p>
				)}
			</div>
		</section>
	);
};

export default Home;
