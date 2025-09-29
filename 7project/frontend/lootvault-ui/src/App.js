import { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Header from "./components/Header";
import Home from "./pages/Home";
import Cart from "./pages/Cart";
import Admin from "./pages/Admin";
import ProductCard from "./components/ProductCard";
import "./App.css";

function App() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [campaigns, setCampaigns] = useState([]);

  const loadResourcesFromDatabase = async () => {
    
    fetch("/api/categories")
    .then(async (data) => {
      setCategories(await data.json());
    })
    .catch((error) => {
      console.log("Error loading categories:", error);
    });

  // Fetch campaigns
  fetch("/api/campaigns")
    .then(async (data) => {
      setCampaigns(await data.json());
    })
    .catch((error) => {
      console.log("Error loading campaigns:", error);
    });

  // Fetch products
  fetch("/api/products")
    .then(async (data) => {
      setProducts(await data.json());
    })
    .catch((error) => {
      console.log("Error loading products:", error);
    });
  };
  // Fetch products on initial render
  useEffect(() => {
    loadResourcesFromDatabase();
  }, []);

  return (
    <Router>
      <div className="app">
        <Header />

        {/* Banner Section */}
        <section className="banner">
          <h1>Welcome to LootVault</h1>
          <p>Your one-stop shop for all things gaming!</p>
        </section>
        <main className="content">
          <Routes>
            <Route
              path="/"
              element={
                <>

                  {/* Info Cards */}
                  <section>
                    <div className="info">
                      <h2>Categories</h2>
                      {categories.length > 0 ? (
                        <ul className="categories list">
                          {categories.map((c, i) => (
                            <ProductCard key={i} title={c.name}/>
                          ))}
                        </ul>
                      ) : (
                        <p className="fallback error"> Could not find categories! :/ Please try again later. </p>
                      )}
                    </div>
                    <div className="info">
                      <h2>Campaigns</h2>
                      {campaigns.length > 0 ? (
                        <ul className="product list">
                          {campaigns.map((p, i) => (
                            <ProductCard key={i} title={p.name} price={p.price} />
                          ))}
                        </ul>
                      ) : (
                        <p className="fallback error"> Could not find products! :/ Please try again later. </p>
                      )}
                    </div>
                    <div className="info">
                      <h2>Products</h2>
                      {products.length > 0 ? (
                        <ul className="product list">
                          {products.map((p, i) => (
                            <ProductCard key={i} title={p.name} price={p.price} />
                          ))}
                        </ul>
                      ) : (
                        <p className="fallback error"> Could not find products! :/ Please try again later. </p>
                      )}
                    </div>
                  </section>
                </>
              }
            />
            <Route path="/cart" element={<Cart />} />
            <Route path="/admin" element={<Admin />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
