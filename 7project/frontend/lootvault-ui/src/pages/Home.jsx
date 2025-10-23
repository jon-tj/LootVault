// lootvault-ui/src/pages/Home.jsx
import { useState, useEffect } from "react";
import ProductCard from "../components/ProductCard";
import { useSearchParams } from "react-router-dom";
import { SearchBar } from "../components/SearchBar";
import { productNameToUrl } from "../services/products";
import IconCard from "../components/IconCard";

const Home = () => {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [campaigns, setCampaigns] = useState([]);

    const [searchParams, setSearchParams] = useSearchParams();
    const filter = searchParams.get("filter") || "";
    const nameQuery = searchParams.get("name") || "";
    const [searchTerm, setSearchTerm] = useState(nameQuery);

    useEffect(() => {
        document.title = searchTerm ? "Searching for: " + searchTerm : "LootVault";
    }, [searchTerm]);

    const loadResourcesFromDatabase = async () => {
        try {
            const catRes = await fetch("/api/products/categories");
            setCategories(await catRes.json());
        } catch (error) {
            console.log("Error loading categories:", error);
        }

        try {
            // build query with category and name
            const query = new URLSearchParams();
            if (filter) query.append("category", filter);
            if (nameQuery) query.append("name", nameQuery);

            const campRes = await fetch(`/api/campaigns?${query.toString()}`);
            setCampaigns(await campRes.json());
        } catch (error) {
            console.log("Error loading campaigns:", error);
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
    };

    // Re-fetch whenever filter or name changes
    useEffect(() => {
        loadResourcesFromDatabase();
    }, [filter, nameQuery]);
    const handleSearch = (term) => {
        const newParams = {};
        if (filter) newParams.filter = filter;
        if (term.trim()) newParams.name = term.trim();

        setSearchParams(newParams);
    };

    return (
        <section>

            <div style={{ margin: "auto", width: "fit-content", marginBottom: "2em" }}>
                <SearchBar
                    placeholder="Search products..."
                    value={searchTerm}
                    onChange={setSearchTerm}
                    onSearch={handleSearch}
                    debouncedSearch={true}
                />
            </div>

            {/* Categories */}
            <div className="info">
                <h2>Categories</h2>
                {categories.length > 0 ? (
                    <ul className="categories list">
                        {categories
                            .filter((c) => c.name !== "Unknown")
                            .map((c, i) => (
                                <IconCard
                                    key={i}
                                    title={c.name}
                                    selected={c.name === filter}
                                    icon={c.icon}
                                    href={
                                        c.name === filter
                                            ? ""
                                            : `/?filter=${c.name}${nameQuery ? `&name=${nameQuery}` : ""}`
                                    }
                                />
                            ))}
                    </ul>
                ) : (
                    <p className="fallback error">
                        Could not find categories! :/ Please try again later.
                    </p>
                )}
            </div>

            {/* Campaigns */}
            <div className="info">
                <h2>Campaigns</h2>
                {campaigns.length > 0 ? (
                    <ul className="campaigns list">
                        {campaigns.map((p, i) => (
                            <ProductCard
                                key={i}
                                title={p.name}
                                price={p.originalPrice}
                                priceBeforeCampaign={p.discountedPrice}
                                href={`/product/${productNameToUrl(p.name)}?source=discount`}
                                description={p.description}
                                img={`api/images/${p.imageUrl}.png`}
                            />
                        ))}
                    </ul>
                ) : (
                    <p className="fallback error">
                        Oops! No campaigns match your search. 😥
                    </p>
                )}
            </div>

            {/* Products */}
            <div className="info">
                <h2>Products</h2>
                {products.length > 0 ? (
                    <ul className="product list">
                        {products.map((p, i) => (
                            <ProductCard
                                key={i}
                                title={p.name}
                                price={p.discountedPrice ?? p.price}
                                priceBeforeCampaign={p.discountedPrice ? p.discountedPrice : -1}
                                href={`/product/${productNameToUrl(p.name)}`}
                                description={p.description}
                                img={`api/images/${p.imageUrl}.png`}
                            />
                        ))}
                    </ul>
                ) : (
                    <p className="fallback error">
                        Oops! No products match your search. 😥
                    </p>
                )}
            </div>
        </section>
    );
};

export default Home;
