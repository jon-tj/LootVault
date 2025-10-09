// lootvault-ui/src/pages/Home.jsx
import { useState, useEffect } from "react";
import ProductCard from "../components/ProductCard";
import { useSearchParams } from "react-router-dom";

const productNameToUrl = (name) => {
    return name.toLowerCase().replaceAll(" ", "-")
}

const Home = () => {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [campaigns, setCampaigns] = useState([]);
    const [searchParams] = useSearchParams(); // setSearchParams
    const filter = searchParams.get("filter") || "";

    useEffect(() => {
        document.title = 'LootVault';
    }, []);

    const loadResourcesFromDatabase = async () => {
        try {
            const catRes = await fetch("/api/products/categories");
            setCategories(await catRes.json());
        } catch (error) {
            console.log("Error loading categories:", error);
        }

        try {
            const campRes = await fetch("/api/campaigns");
            setCampaigns(await campRes.json());
        } catch (error) {
            console.log("Error loading campaigns:", error);
        }

        try {
            const prodRes = await fetch(filter ? `/api/products?category=${filter}` : "/api/products");
            setProducts(await prodRes.json());
        } catch (error) {
            console.log("Error loading products:", error);
        }
    };

    // Re-fetch products whenever the `filter` query param changes
    useEffect(() => {
        loadResourcesFromDatabase();
    }, [filter]);

    // inside a component after login

    /*const { fetchWithToken } = useApi();
    const createProduct = async (product) => {
    const res = await fetchWithToken("/api/fetchtest", {
        method: "POST",
        body: JSON.stringify(product)
    });
    if (!res.ok) {
        const txt = await res.text();
        throw new Error(`API error ${res.status}: ${txt}`);
    }
    return res.json();
    };*/

    return (
        <section>
            <div className="info">
                <h2>Categories</h2>
                {categories.length > 0 ? (
                    <ul className="categories list">
                        {categories
                            .filter(c => c.name !== "Unknown")
                            .map((c, i) => (
                                <ProductCard
                                    key={i}
                                    title={c.name}
                                    selected={c.name === filter}
                                    icon={c.icon}
                                    href={c.name === filter ? '' : `/?filter=${c.name}`} // this updates the URL without reload
                                />
                            ))}
                    </ul>
                ) : (
                    <p className="fallback error">Could not find categories! :/ Please try again later.</p>
                )}
            </div>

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
                    <p className="fallback error">Oops! No campaigns match your search. 😥</p>
                )}
            </div>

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
                    <p className="fallback error">Oops! No products match your search. 😥</p>
                )}
            </div>
        </section>
    )
}

export default Home;
