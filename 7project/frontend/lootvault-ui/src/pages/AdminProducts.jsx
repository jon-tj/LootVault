import { useEffect, useMemo, useState, useContext } from "react";
import { AuthContext } from "../js/AuthContext";
import { imageSrc } from "../services/images";
import AdminCardComponent from "../components/AdminCardComponent";
import { attachHub, CONSOLE_LEVEL, typesOfLevels } from "../services/realtime";
import { normalize } from "../services/normalize";
import { CATEGORY_NAMES, toCategoryId, useAuthHeaders } from "../admin/shared";
import ImagePickerModal from "../components/ImagePickerModal";

const AdminProducts = () => {
  const { token } = useContext(AuthContext);
  const headers = useAuthHeaders();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState(null);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const [newProduct, setNewProduct] = useState({
    name: "",
    price: "",
    description: "",
    category: "",
    imageFile: null,
    imagePreview: null,
    imageMode: "upload",
    existingImageUrl: "",
  });

  // Modal state
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imageModalTarget, setImageModalTarget] = useState({ type: "new", id: null });

  useEffect(() => {
    loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function loadProducts() {
    setLoading(true);
    setPageError(null);
    try {
      const res = await fetch("/api/products", { headers, credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch products: ${res.status}`);
      const data = await res.json();

      const normalized = (data || []).map((p) => {
        const idString = toCategoryId(p.category);
        const name =
          typeof p.category === "number"
            ? CATEGORY_NAMES[p.category] || String(p.category)
            : String(p.category ?? "");
        return {
          ...p,
          category: idString,
          _categoryId: idString,
          _categoryName: name,
          imagePreview: imageSrc(p.imageUrl),
        };
      });

      setProducts(normalized);
    } catch (e) {
      console.error(e);
      setPageError(e?.message || String(e));
    } finally {
      setLoading(false);
    }
  }

  const categoryOptions = useMemo(() => {
    const set = new Set(products.map((p) => p._categoryName).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const existingImages = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (const p of products) {
      const url = p?.imageUrl || "";
      if (!url || seen.has(url)) continue;
      seen.add(url);
      list.push({
        url,
        label: p?.name ? `${p.name}` : url.split("/").pop() || url,
        preview: imageSrc(url),
      });
    }
    list.sort((a, b) => a.label.localeCompare(b.label));
    return list;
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

  useEffect(() => {
    const { connection: conn, detach } = attachHub("/hubs/products", () => token || null);
    const onChange = (msg) => {
      if (CONSOLE_LEVEL === typesOfLevels.INFORMATION) console.log("[admin] productChanged:", msg);
      setProducts((prev) => {
        if (msg.kind === "deleted") {
          const id = msg.Id ?? msg.id;
          return prev.filter((x) => x.id !== id);
        }
        if (!msg.product) return prev;
        const np = normalize(msg.product);
        const i = prev.findIndex((x) => x.id === np.id);
        if (i === -1) return [np, ...prev];
        const copy = prev.slice();
        copy[i] = { ...copy[i], ...np };
        return copy;
      });
    };
    conn.on("productChanged", onChange);
    let cancelled = false;
    (async () => {
      try {
        await conn.ensureStarted();
        if (!cancelled && CONSOLE_LEVEL === typesOfLevels.INFORMATION) console.log("Admin hub connected");
      } catch (e) {
        if (!cancelled) console.error("Admin hub start failed", e);
      }
    })();
    return () => {
      cancelled = true;
      conn.off("productChanged", onChange);
      detach();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  function openImageModalForNew() {
    setImageModalTarget({ type: "new", id: null });
    setImageModalOpen(true);
  }
  function openImageModalForExisting(productId) {
    setImageModalTarget({ type: "existing", id: productId });
    setImageModalOpen(true);
  }
  function handleImageChosen({ file, url, preview }) {
    if (imageModalTarget.type === "new") {
      setNewProduct((p) => ({
        ...p,
        imageFile: file || null,
        existingImageUrl: url || "",
        imageMode: url ? "existing" : "upload",
        imagePreview: preview || null,
      }));
      return;
    }
    if (imageModalTarget.type === "existing" && imageModalTarget.id != null) {
      setProducts((prev) =>
        prev.map((x) =>
          x.id === imageModalTarget.id
            ? {
                ...x,
                imageFile: file || null,
                existingImageUrl: url || "",
                imageMode: url ? "existing" : "upload",
                imagePreview: preview || x.imagePreview,
              }
            : x
        )
      );
    }
  }

  async function handleUpdate(p) {
    const formData = new FormData();
    formData.append("name", p.name);
    formData.append("price", p.price);
    formData.append("description", p.description || "");
    formData.append("category", p._categoryId ?? toCategoryId(p.category));
    if (p.imageFile) {
      formData.append("image", p.imageFile);
    } else if (p.imageMode === "existing" && p.existingImageUrl) {
      formData.append("imageUrl", p.existingImageUrl);
    }
    try {
      const res = await fetch(`/api/products/${p.id}`, {
        method: "PUT",
        body: formData,
        headers: { ...headers },
        credentials: "include",
      });
      if (!res.ok) throw new Error("Update failed");
      await loadProducts();
    } catch (e) {
      console.error(e);
      alert(e?.message || String(e));
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete product?")) return;
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "DELETE",
        headers: { ...headers },
        credentials: "include",
      });
      if (!res.ok) throw new Error("Delete failed");
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch (e) {
      console.error(e);
      alert(e?.message || String(e));
    }
  }

  async function handleAdd() {
    const formData = new FormData();
    formData.append("name", newProduct.name);
    formData.append("description", newProduct.description);
    formData.append("price", newProduct.price);
    formData.append("category", toCategoryId(newProduct.category));

    if (newProduct.imageMode === "existing" && newProduct.existingImageUrl) {
      formData.append("imageUrl", newProduct.existingImageUrl);
    } else if (newProduct.imageFile) {
      formData.append("image", newProduct.imageFile);
    }

    try {
      const res = await fetch("/api/products", {
        method: "POST",
        body: formData,
        headers: { ...headers },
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
        imageMode: "upload",
        existingImageUrl: "",
      });
      await loadProducts();
    } catch (e) {
      console.error(e);
      alert(e?.message || String(e));
    }
  }

  return (
    <section style={ui.container}>
      <header style={ui.headerRow}>
        <h1 style={{ margin: 0 }}>Products — Admin</h1>
      </header>

      {loading && <p>Loading products…</p>}
      {pageError && <p style={{ color: "#ef4444" }}>Error: {pageError}</p>}

      {!loading && !pageError && (
        <div style={ui.layout}>
          <div style={ui.leftCol}>
            <div style={ui.controlsRow}>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or description…"
                style={ui.search}
              />

              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} style={ui.select}>
                <option value="">All categories</option>
                {categoryOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>

              <button style={ui.refreshInlineBtn} onClick={loadProducts}>
                Refresh
              </button>
            </div>

            <div style={ui.grid}>
              <AdminCardComponent
                product={newProduct}
                setProducts={setNewProduct}
                onSave={handleAdd}
                isNew
                onImageClick={openImageModalForNew}
              />

              {visibleProducts.map((p) => (
                <AdminCardComponent
                  key={p.id}
                  product={p}
                  setProducts={setProducts}
                  onSave={handleUpdate}
                  onDelete={handleDelete}
                  onImageClick={() => openImageModalForExisting(p.id)}
                />
              ))}
            </div>
          </div>

          <aside style={ui.rightCol}>
            <div style={ui.card}>
              <h3 style={{ margin: 0 }}>Tips</h3>
              <ul style={{ margin: 8, paddingLeft: 18, color: "#4b5563" }}>
                <li>Click an image to pick from existing or upload a new one.</li>
              </ul>
            </div>
          </aside>
        </div>
      )}

      <ImagePickerModal
        open={imageModalOpen}
        onClose={() => setImageModalOpen(false)}
        onConfirm={handleImageChosen}
        existingImages={existingImages}
        initialMode="existing"
      />
    </section>
  );
};

const ui = {
  container: { maxWidth: 1200, margin: "0 auto", padding: 20, fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif" },
  headerRow: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  layout: { display: "grid", gridTemplateColumns: "1fr 320px", gap: 16, alignItems: "start" },
  leftCol: { display: "flex", flexDirection: "column", gap: 16 },
  rightCol: { position: "sticky", top: 24, alignSelf: "start" },
  controlsRow: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" },
  search: { padding: "8px 10px", borderRadius: 8, border: "1px solid #e5e7eb", minWidth: 260, flex: "1 1 320px" },
  select: { padding: "8px 10px", borderRadius: 8, border: "1px solid #e5e7eb" },
  refreshInlineBtn: { padding: "8px 12px", border: "1px solid #e5e7eb", borderRadius: 8, background: "#fff", cursor: "pointer" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 16, alignItems: "stretch" },
  card: { background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, padding: 12 },
};

export default AdminProducts;