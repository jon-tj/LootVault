import { useState, useEffect, useContext, useMemo } from "react";
import AdminCardComponent from "../components/AdminCardComponent";
import { AuthContext } from "../js/AuthContext";

const CATEGORY_NAMES = ["Unknown", "Games", "Accessories", "Consoles", "Merch", "Buffs"];

const AdminProducts = () => {
  const { token } = useContext(AuthContext);

  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const [newProduct, setNewProduct] = useState({
    name: "",
    price: "",
    description: "",
    category: "",
    imageFile: null,
    imagePreview: null,
  });

  const authHeaders = () => (token ? { Authorization: `Bearer ${token}` } : {});

  useEffect(() => {
    loadProducts();
  }, []);

  async function loadProducts() {
    try {
      const res = await fetch("/api/products");
      const data = await res.json();

      const normalized = (data || []).map((p) => {
        const cat =
          typeof p.category === "number"
            ? CATEGORY_NAMES[p.category] || String(p.category)
            : String(p.category ?? "");
        return {
          ...p,
          _categoryName: cat,
          imagePreview: `api/images/${p.imageUrl}.png`,
        };
      });

      setProducts(normalized);
    } catch (err) {
      console.error("Error loading products:", err);
    }
  }

  const categoryOptions = useMemo(() => {
    const set = new Set(products.map((p) => p._categoryName).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const visibleProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter && p._categoryName !== categoryFilter) return false;
      if (!q) return true;
      const hay = `${p.name} ${p.description ?? ""} ${p._categoryName}`.toLowerCase();
      return hay.includes(q);
    });
  }, [products, search, categoryFilter]);

  const handleUpdate = async (p) => {
    const formData = new FormData();
    formData.append("name", p.name);
    formData.append("price", p.price);
    formData.append("description", p.description || "");
    formData.append("category", p.category ?? "");
    if (p.imageFile) formData.append("image", p.imageFile);

    try {
      const res = await fetch(`/api/products/${p.id}`, {
        method: "PUT",
        body: formData,
        headers: { ...authHeaders() },
        credentials: "include",
      });
      if (!res.ok) throw new Error("Update failed");
      await loadProducts();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "DELETE",
        headers: { ...authHeaders() },
        credentials: "include",
      });
      if (!res.ok) throw new Error("Delete failed");
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const handleAdd = async () => {
    const formData = new FormData();
    formData.append("name", newProduct.name);
    formData.append("description", newProduct.description);
    formData.append("price", newProduct.price);
    formData.append("category", newProduct.category);
    if (newProduct.imageFile) formData.append("image", newProduct.imageFile);

    try {
      const res = await fetch("/api/products", {
        method: "POST",
        body: formData,
        headers: { ...authHeaders() },
        credentials: "include",
      });
      if (!res.ok) {
        const text = await res.text();
        console.error("Add failed:", res.status, text);
        throw new Error("Add failed");
      }
      setNewProduct({
        name: "",
        price: "",
        description: "",
        category: "",
        imageFile: null,
        imagePreview: null,
      });
      await loadProducts();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <section style={styles.container}>
      <header style={styles.header}>
        <h1 style={styles.title}>Products — Admin</h1>
      </header>

      <div style={styles.controlsRow}>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or description…"
          style={styles.search}
        />

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          style={styles.select}
        >
          <option value="">All categories</option>
          {categoryOptions.map((name) => (
            <option key={name} value={name}>{name}</option>
          ))}
        </select>

        <button style={styles.refreshBtn} onClick={loadProducts}>Refresh</button>
      </div>

      <div style={styles.grid}>
        {visibleProducts.map((p) => (
          <AdminCardComponent
            key={p.id}
            product={p}
            setProducts={setProducts}
            onSave={handleUpdate}
            onDelete={handleDelete}
          />
        ))}

        <AdminCardComponent
          product={newProduct}
          setProducts={setNewProduct}
          onSave={handleAdd}
          isNew
        />
      </div>
    </section>
  );
};

const styles = {
  container: {
    maxWidth: 1100,
    margin: "0 auto",
    padding: 20,
    fontFamily:
      "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
  },
  header: {
    display: "flex",
    alignItems: "baseline",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  title: {
    margin: 0,
    fontSize: "clamp(22px, 3vw, 32px)",
    fontWeight: 800,
    color: "#111827",
    letterSpacing: "-0.02em",
  },
  controlsRow: {
    display: "flex",
    gap: 10,
    alignItems: "center",
    flexWrap: "wrap",
    marginBottom: 14,
  },
  search: {
    flex: "1 1 360px",
    minWidth: 260,
    padding: "10px 12px",
    border: "1px solid #e5e7eb",
    borderRadius: 10,
    boxSizing: "border-box",
  },
  select: {
    padding: "10px 12px",
    border: "1px solid #e5e7eb",
    borderRadius: 10,
    background: "#fff",
    boxSizing: "border-box",
  },
  refreshBtn: {
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid #e5e7eb",
    background: "#fff",
    cursor: "pointer",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
    gap: 16,
    alignItems: "stretch",
  },
};

export default AdminProducts;
