// lootvault-ui/src/pages/Home.jsx
import { useState, useEffect } from "react";
import ProductCard from "../components/ProductCard";
import { useSearchParams } from "react-router-dom";

const productNameToUrl = (name) => {
    return name.toLowerCase().replaceAll(" ", "-");
};

const Home = () => {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [campaigns, setCampaigns] = useState([]);

    const [searchParams, setSearchParams] = useSearchParams();
    const filter = searchParams.get("filter") || "";
    const nameQuery = searchParams.get("name") || "";
    const [searchTerm, setSearchTerm] = useState(nameQuery);

    useEffect(() => {
        document.title = "LootVault";
    }, []);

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

    // Handle search form submission
    const handleSearch = (e) => {
        e.preventDefault();

        const newParams = {};
        if (filter) newParams.filter = filter;
        if (searchTerm.trim()) newParams.name = searchTerm.trim();

        setSearchParams(newParams);
    };

    return (
        <section>
            {/* Search Bar */}
            <div className="search-bar" style={{ margin: "1rem 0" }}>
                <form onSubmit={handleSearch}>
                    <input
                        type="text"
                        placeholder="Search products or campaigns by name..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{
                            padding: "0.5rem 1rem",
                            width: "60%",
                            maxWidth: "400px",
                            borderRadius: "8px",
                            border: "1px solid #ccc",
                            marginRight: "0.5rem"
                        }}
                    />
                    <button type="submit" style={{ padding: "0.5rem 1rem" }}>
                        Search
                    </button>
                </form>
            </div>

            {/* Categories */}
            <div className="info">
                <h2>Categories</h2>
                {categories.length > 0 ? (
                    <ul className="categories list">
                        {categories
                            .filter((c) => c.name !== "Unknown")
                            .map((c, i) => (
                                <ProductCard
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
                                price={p.price}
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
