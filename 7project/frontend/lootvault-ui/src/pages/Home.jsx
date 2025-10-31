import { useCallback, useState, useEffect, useRef } from "react";
import ProductCard from "../components/ProductCard";
import { useSearchParams } from "react-router-dom";
import { SearchBar } from "../components/SearchBar";
import { productNameToUrl } from "../services/products";
import IconCard from "../components/IconCard";
import { imageSrc } from "../services/images";
import { attachHub, CONSOLE_LEVEL, typesOfLevels } from "../services/realtime";
import { normalize } from "../services/normalize";

const Home = () => {
	const productsPerPage = 8;
	const [page, setPage] = useState(1);
	const [hasMore, setHasMore] = useState(true);

	const [products, setProducts] = useState([]);
	const [categories, setCategories] = useState([]);

	const [searchParams, setSearchParams] = useSearchParams();
	const filter = searchParams.get("filter") || "";
	const nameQuery = searchParams.get("name") || "";
	const [searchTerm, setSearchTerm] = useState(nameQuery);

	useEffect(() => {
		document.title = searchTerm ? "Searching for: " + searchTerm : "LootVault";
	}, [searchTerm]);

	const filterRef = useRef(filter);
	const nameQueryRef = useRef(nameQuery);
	const categoriesRef = useRef(categories);

	useEffect(() => {
		filterRef.current = filter;
	}, [filter]);
	useEffect(() => {
		nameQueryRef.current = nameQuery;
	}, [nameQuery]);
	useEffect(() => {
		categoriesRef.current = categories;
	}, [categories]);

	// Load categories (only once)
	useEffect(() => {
		const loadCategories = async () => {
			try {
				const catRes = await fetch("/api/products/categories");
				setCategories(await catRes.json());
			} catch (error) {
				console.log("Error loading categories:", error);
			}
		};
		loadCategories();
	}, []);

	function mergeUniqueById(prev, incoming) {
		const seen = new Set(prev.map((x) => x?.id));
		return [...prev, ...incoming.filter((x) => x && !seen.has(x.id))];
	}

	// Load products for the current page
	const loadProducts = useCallback(async () => {
		try {
			const query = new URLSearchParams();
			if (filter) query.append("category", filter);
			if (nameQuery) query.append("name", nameQuery);
			query.append("page", page);
			query.append("itemsPerPage", productsPerPage);

			const prodRes = await fetch(`/api/products?${query.toString()}`);
			const newProducts = (await prodRes.json()).filter((p) => p && p.id != null);
			setProducts((prev) => (page === 1 ? newProducts : mergeUniqueById(prev, newProducts)));
			setHasMore(newProducts.length >= productsPerPage);
		} catch (error) {
			console.log("Error loading products:", error);
		}
	}, [filter, nameQuery, page]);

	useEffect(() => {
		loadProducts();
	}, [loadProducts]);

	// Reset when filters or search changes
	useEffect(() => {
		setProducts([]);
		setPage(1);
		setHasMore(true);
	}, [filter, nameQuery]);

	useEffect(() => {
		// SignalR connection for real-time updates
		const { connection: conn, detach } = attachHub("/hubs/products");

		const onChange = (msg) => {
			const map = new Map();
			categoriesRef.current.forEach((c) => map.set(c.id ?? c.name, c.name));

			const matchesFilters = (p) => {
				const catVal = p.Category ?? p.category;
				const categoryName = map.get(catVal) || p.CategoryName || p.categoryName || "";
				const f = filterRef.current;
				const q = (nameQueryRef.current || "").toLowerCase();
				if (f && categoryName !== f) return false;
				if (q) {
					const hay = `${p.Name ?? p.name ?? ""} ${p.Description ?? p.description ?? ""} ${categoryName}`.toLowerCase();
					if (!hay.includes(q)) return false;
				}
				return true;
			};

			setProducts((prev) => {
				if (msg.kind === "deleted") return prev.filter((x) => x.id !== (msg.Id ?? msg.id));
				if (!msg.product) return prev;

				if (!matchesFilters(msg.product)) {
					const exists = prev.some((x) => x.id === msg.product.Id);
					return exists ? prev.filter((x) => x.id !== msg.product.Id) : prev;
				}

				const mapped = normalize(msg.product);
				const i = prev.findIndex((x) => x.id === mapped.id);
				if (i === -1) return [mapped, ...prev];
				const copy = prev.slice();
				copy[i] = { ...copy[i], ...mapped };
				return copy;
			});
		};

		conn.on("productChanged", onChange);

		let cancelled = false;
		(async () => {
			try {
				await conn.ensureStarted();
				if (!cancelled && CONSOLE_LEVEL === typesOfLevels.INFORMATION) console.log("Home hub connected");
			} catch (e) {
				if (!cancelled) console.error("Home hub start failed", e);
			}
		})();

		return () => {
			cancelled = true;
			conn.off("productChanged", onChange);
			detach();
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	// Infinite scroll listener
	useEffect(() => {
		const handleScroll = () => {
			if (!hasMore) return;
			if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 200) {
				setPage((prev) => prev + 1);
			}
		};

		window.addEventListener("scroll", handleScroll);
		return () => window.removeEventListener("scroll", handleScroll);
	}, [hasMore]);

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
							.filter((c) => c.name && c.name !== "Unknown")
							.map((c) => (
								<IconCard key={`${c.id ?? "noid"}:${c.name}`} title={c.name} selected={c.name === filter} icon={c.icon} href={c.name === filter ? "" : `/?filter=${c.name}${nameQuery ? `&name=${nameQuery}` : ""}`} />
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
						{discountedProducts
							.filter((p) => p && p.id != null)
							.map((p) => (
								<ProductCard key={`campaign:${p.id}`} title={p.name} price={p.discountedPrice} priceBeforeCampaign={p.price} href={`/product/${productNameToUrl(p.name)}?source=discount`} description={p.description} img={imageSrc(p.imageUrl)} />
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
						{products
							.filter((p) => p && p.id != null)
							.map((p) => {
								const isDiscounted = p.discountedPrice != null && p.discountedPrice !== undefined;
								const displayPrice = isDiscounted ? p.discountedPrice : p.price;
								const priceBefore = isDiscounted ? p.price : -1;

								return <ProductCard key={`product:${p.id}`} title={p.name} price={displayPrice} priceBeforeCampaign={priceBefore} href={`/product/${productNameToUrl(p.name)}`} description={p.description} img={imageSrc(p.imageUrl)} />;
							})}
					</ul>
				) : (
					<p className="fallback error">Oops! No products match your search. 😥</p>
				)}
				{hasMore && <p style={{ textAlign: "center", marginTop: "1em" }}>Loading more products...</p>}
			</div>
		</section>
	);
};

export default Home;
