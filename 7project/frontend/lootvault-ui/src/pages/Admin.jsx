import { useState, useEffect, useContext } from "react";
import AdminCardComponent from "../components/AdminCardComponent";
import { AuthContext } from "../js/AuthContext";

const Admin = () => {
  const { token } = useContext(AuthContext);
  const [products, setProducts] = useState([]);
  const [newProduct, setNewProduct] = useState({
    name: "",
    price: "",
    description: "",
    category: "",
    imageFile: null,
    imagePreview: null,
  });

  const loadProducts = async () => {
    try {
      const res = await fetch("/api/products");
      const data = await res.json();
      setProducts(
        data.map((p) => ({
          ...p,
          imagePreview: `api/images/${p.imageUrl}.png`,
        }))
      );
    } catch (err) {
      console.error("Error loading products:", err);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleUpdate = async (p) => {
    const formData = new FormData();
    formData.append("name", p.name);
    formData.append("price", p.price);
    formData.append("description", p.description || "");
    formData.append("category", p.category || "");
    if (p.imageFile) formData.append("image", p.imageFile);

    try {
      const res = await fetch(`/api/products/${p.id}`, {
        method: "PUT",
        body: formData,
        headers: {
          "Authorization": `Bearer ${token}`,
        },
        credentials: "include", // optional (need if using cookies)
      });
      if (!res.ok) throw new Error("Update failed");
      loadProducts();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`
        },
        credentials: "include", // optional (need if using cookies)
      }
      );
      if (!res.ok) throw new Error("Delete failed");
      setProducts(products.filter((p) => p.id !== id));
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
        headers: {
          "Authorization": `Bearer ${token}`
        },
        credentials: "include", // optional (need if using cookies)
      });

      if (!res.ok) {
        const text = await res.text();
        console.error("Add failed:", res.status, text);
        throw new Error("Add failed");

      }
      setNewProduct({ name: "", price: "", description: "", category: "", imageFile: null, imagePreview: null });
      loadProducts();

    } catch (err) {
      console.error(err);
    }
  };

  return (
    <section style={styles.container}>
      <h1>Admin Dashboard</h1>

      <div style={styles.grid}>
        {products.map((p) => (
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
    maxWidth: "900px",
    margin: "0 auto",
    padding: "20px",
    fontFamily: "sans-serif",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
    gap: "20px",
  },
  card: {
    border: "1px solid #ccc",
    borderRadius: "8px",
    padding: "10px",
    textAlign: "center",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    background: "#fff",
  },
  imageWrapper: {
    width: "100px",
    height: "100px",
    marginBottom: "10px",
    cursor: "pointer",
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    borderRadius: "6px",
  },
  imagePlaceholder: {
    width: "100%",
    height: "100%",
    background: "#eee",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    fontSize: "2rem",
    borderRadius: "6px",
  },
  input: {
    marginBottom: "5px",
    width: "80%",
    padding: "5px",
    borderRadius: "4px",
    border: "1px solid #ccc",
    textAlign: "center",
  },
  actions: {
    display: "flex",
    justifyContent: "center",
    gap: "10px",
  },
  button: {
    padding: "5px 10px",
    border: "none",
    borderRadius: "4px",
    backgroundColor: "#28a745",
    color: "#fff",
    cursor: "pointer",
  },
};

export default Admin;
