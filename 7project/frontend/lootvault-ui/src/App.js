import { useState } from "react";

function App() {
  const [products, setProducts] = useState([]);

  const fetchProducts = async () => {
    const res = await fetch("/api/products");
    const data = await res.json();
    setProducts(data);
  };

  return (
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
  );
}

export default App;
