import React from "react";
import { categoryOptions } from "../services/categories";

const AdminCardComponent = ({ product, setProducts, onSave, onDelete, isNew = false }) => {
  return (
    <div style={styles.card}>
      <div
        style={styles.imageWrapper}
        onClick={() => document.getElementById(`file-${product.id || "new"}`).click()}
      >
        {product.imagePreview ? (
          <img src={"../" + product.imagePreview} alt={product.name || "Preview"} style={styles.image} />
        ) : (
          <div style={styles.imagePlaceholder}>+</div>
        )}
        <input
          type="file"
          id={`file-${product.id || "new"}`}
          accept="image/png, image/jpeg"
          style={{ display: "none" }}
          onChange={(e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
              const updated = { ...product, imageFile: file, imagePreview: ev.target.result };
              if (isNew) {
                setProducts(updated); // setNewProduct
              } else {
                setProducts((prev) =>
                  prev.map((p) => (p.id === product.id ? updated : p))
                );
              }
            };

            reader.readAsDataURL(file);
          }}
        />
      </div>

      <input
        type="text"
        value={product.name}
        onChange={(e) =>
          isNew
            ? setProducts((prev) => ({ ...prev, name: e.target.value }))
            : setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, name: e.target.value } : p)))
        }
        placeholder="Product name"
        style={styles.input}
      />
      <input
        type="text"
        value={product.description || ""}
        onChange={(e) =>
          isNew
            ? setProducts((prev) => ({ ...prev, description: e.target.value }))
            : setProducts((prev) =>
              prev.map((p) => (p.id === product.id ? { ...p, description: e.target.value } : p))
            )
        }
        placeholder="Description"
        style={styles.input}
      />
      <select
        value={product.category || ""}
        onChange={(e) => {
          const value = parseInt(e.target.value, 10);
          if (isNew) {
            setProducts((prev) => ({ ...prev, category: value }));
          } else {
            setProducts((prev) =>
              prev.map((p) =>
                p.id === product.id ? { ...p, category: value } : p
              )
            );
          }
        }}
        style={styles.input}
      >
        <option value="">Select Category</option>
        {categoryOptions.map((c) => (
          <option key={c.id} value={c.id}>
            {c.label}
          </option>
        ))}
      </select>

      <input
        type="number"
        value={product.price}
        step="0.01"
        onChange={(e) =>
          isNew
            ? setProducts((prev) => ({ ...prev, price: e.target.value }))
            : setProducts((prev) =>
              prev.map((p) => (p.id === product.id ? { ...p, price: e.target.value } : p))
            )
        }
        placeholder="Price"
        style={styles.input}
      />

      <div style={styles.actions}>
        <button onClick={() => onSave(product)} style={styles.button}>
          {isNew ? "Add Product" : "Save"}
        </button>
        {console.log("avc", product, "|", onDelete,"|")}
        {!isNew && onDelete && (
          <button
            onClick={() => onDelete(product.id)}
            style={{ ...styles.button, backgroundColor: "#f55" }}
          >
            Delete
          </button>
        )}
      </div>
    </div>
  );
};

const styles = {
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


export default AdminCardComponent;
