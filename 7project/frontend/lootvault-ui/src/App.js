import { useState } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Header from "./components/Header";
import Home from "./pages/Home";
import Cart from "./pages/Cart";
import Admin from "./pages/Admin";

function App() {
  const [products, setProducts] = useState([]);

  const fetchProducts = async () => {
    try {
      const res = await fetch("/api/products");
      const data = await res.json();
      setProducts(data);
    } catch (error) {
      console.error("Error fetching products:", error);
    }
  };

  return (
    <Router>
      <div>
        <Header />
        <main style={{ padding: "20px" }}>
          <Routes>
            <Route
              path="/"
              element={
                <div>
                  <h1>LootVault Frontend</h1>
                  <button onClick={fetchProducts}>Fetch Products</button>
                  <ul>
                    {products.map((p, i) => (
                      <li key={i}>
                        {p.name} - ${p.price}
                      </li>
                    ))}
                  </ul>
                </div>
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
