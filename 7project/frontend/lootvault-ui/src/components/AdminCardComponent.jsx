import { categoryOptions as DEFAULT_CATEGORY_OPTIONS } from "../services/categories";

const AdminCardComponent = ({
  product,
  setProducts,
  onSave,
  onDelete,
  isNew = false,
  categoryOptions = DEFAULT_CATEGORY_OPTIONS,
  onImageClick,
}) => {
  const fileId = `file-${product.id || "new"}`;

  const handleImageClick = () => {
    if (onImageClick) {
      onImageClick();
    } else {
      document.getElementById(fileId)?.click();
    }
  };

  return (
    <div style={styles.card}>
      <button
        type="button"
        style={styles.imageBtn}
        onClick={handleImageClick}
        title={
          onImageClick
            ? "Pick image (existing or upload)"
            : product.imagePreview
              ? "Change image"
              : "Upload image"
        }
      >
        {product.imagePreview ? (
          <img src={product.imagePreview} alt={product.name || "Preview"} style={styles.image} />
        ) : (
          <div style={styles.imagePlaceholder}>+</div>
        )}
      </button>

      <input
        id={fileId}
        type="file"
        accept="image/png, image/jpeg"
        style={{ display: "none" }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = (ev) => {
            const updated = {
              ...product,
              imageFile: file,
              imagePreview: ev.target.result,
              imageMode: "upload",
              existingImageUrl: "",
            };
            if (isNew) {
              setProducts(updated);
            } else {
              setProducts((prev) => prev.map((p) => (p.id === product.id ? updated : p)));
            }
          };
          reader.readAsDataURL(file);
        }}
      />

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

      <textarea
        value={product.description || ""}
        onChange={(e) =>
          isNew
            ? setProducts((prev) => ({ ...prev, description: e.target.value }))
            : setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, description: e.target.value } : p)))
        }
        placeholder="Description"
        style={{ ...styles.input, minHeight: 72, resize: "vertical" }}
      />

      <select
        value={product.category || ""}
        onChange={(e) => {
          const value = parseInt(e.target.value, 10);
          if (isNew) {
            setProducts((prev) => ({ ...prev, category: value }));
          } else {
            setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, category: value } : p)));
          }
        }}
        style={styles.select}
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
            : setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, price: e.target.value } : p)))
        }
        placeholder="Price"
        style={styles.input}
      />

      <div style={styles.actions}>
        <button onClick={() => onSave(product)} style={styles.primaryBtn}>
          {isNew ? "Add Product" : "Save"}
        </button>
        {!isNew && onDelete && (
          <button onClick={() => onDelete(product.id)} style={styles.dangerBtn}>
            Delete
          </button>
        )}
      </div>
    </div>
  );
};

const styles = {
  card: {
    background: "#fff",
    border: "1px solid #e5e7eb",
    borderRadius: 12,
    padding: 12,
    textAlign: "center",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 8,
  },
  imageBtn: {
    width: 120,
    height: 120,
    borderRadius: 12,
    border: "1px solid #e5e7eb",
    background: "#fff",
    padding: 0,
    cursor: "pointer",
    overflow: "hidden",
  },
  image: { width: "100%", height: "100%", objectFit: "cover", display: "block" },
  imagePlaceholder: {
    width: "100%",
    height: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#f3f4f6",
    color: "#6b7280",
    fontSize: 28,
  },
  input: {
    padding: "8px 10px",
    borderRadius: 8,
    border: "1px solid #e5e7eb",
    width: "100%",
    boxSizing: "border-box",
  },
  select: {
    padding: "8px 10px",
    borderRadius: 8,
    border: "1px solid #e5e7eb",
    width: "100%",
  },
  actions: { display: "flex", gap: 8, marginTop: 4 },
  primaryBtn: {
    padding: "6px 10px",
    borderRadius: 8,
    border: "1px solid #dcfce7",
    background: "#ecfdf5",
    color: "#065f46",
    cursor: "pointer",
    fontWeight: 500,
  },
  dangerBtn: {
    padding: "6px 10px",
    borderRadius: 8,
    border: "1px solid #fee2e2",
    background: "#fff7f7",
    color: "#b91c1c",
    cursor: "pointer",
    fontWeight: 500,
  },
};

export default AdminCardComponent;
