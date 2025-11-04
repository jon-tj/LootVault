import { useEffect, useMemo, useRef, useState } from "react";
import { imageSrc } from "../services/images";

const THUMB = 156;
const GRID_GAP = 10;
const VISIBLE_ROWS = 2;
const LABEL_H = 38;
const MAX_GRID_HEIGHT = VISIBLE_ROWS * (THUMB + LABEL_H) + (VISIBLE_ROWS - 1) * GRID_GAP;

export default function ImagePickerModal({
	open,
	onClose,
	onConfirm, // ({ file, url, preview })
	existingImages = [], // [{ url, label, preview }]
	initialMode = "existing",
}) {
	const [mode, setMode] = useState(initialMode);
	const [selectedUrl, setSelectedUrl] = useState("");
	const [file, setFile] = useState(null);
	const [filePreview, setFilePreview] = useState(null);
	const [dragging, setDragging] = useState(false);
	const [search, setSearch] = useState("");
	const inputRef = useRef(null);

	useEffect(() => {
		if (!open) {
			setSelectedUrl("");
			setFile(null);
			setFilePreview(null);
			setSearch("");
			setDragging(false);
			setMode(initialMode);
		}
	}, [open, initialMode]);

	useEffect(() => {
		if (!file) {
			setFilePreview(null);
			return;
		}
		const reader = new FileReader();
		reader.onload = () => setFilePreview(reader.result);
		reader.readAsDataURL(file);
	}, [file]);

	const filtered = useMemo(() => {
		const q = search.trim().toLowerCase();
		if (!q) return existingImages;
		return existingImages.filter((x) => (x.label || x.url).toLowerCase().includes(q));
	}, [existingImages, search]);

	function confirm() {
		if (mode === "existing" && selectedUrl) {
			onConfirm?.({ file: null, url: selectedUrl, preview: imageSrc(selectedUrl) });
			onClose?.();
			return;
		}
		if (mode === "upload" && file) {
			onConfirm?.({ file, url: "", preview: filePreview });
			onClose?.();
			return;
		}
	}

	function takeFiles(files) {
		const f = files?.[0];
		if (!f) return;
		setFile(f);
	}

	function onDrop(e) {
		e.preventDefault();
		e.stopPropagation();
		setDragging(false);
		takeFiles(e.dataTransfer.files);
	}

	if (!open) return null;

	return (
		<div style={styles.backdrop} onClick={onClose}>
			<div style={styles.modal} onClick={(e) => e.stopPropagation()}>
				<header style={styles.header}>
					<strong>Pick an image</strong>
					<button style={styles.iconBtn} onClick={onClose} aria-label="Close">
						✕
					</button>
				</header>

				<div style={styles.tabBar}>
					<button style={{ ...styles.tabBtn, ...(mode === "existing" ? styles.tabActive : {}) }} onClick={() => setMode("existing")}>
						Use existing
					</button>
					<button style={{ ...styles.tabBtn, ...(mode === "upload" ? styles.tabActive : {}) }} onClick={() => setMode("upload")}>
						Upload new
					</button>
				</div>

				{mode === "existing" ? (
					<div style={{ display: "grid", gap: GRID_GAP }}>
						<input placeholder="Search images…" value={search} onChange={(e) => setSearch(e.target.value)} style={styles.input} />
						<div style={{ maxHeight: MAX_GRID_HEIGHT, overflow: "auto", paddingRight: 2, paddingBottom: 9 }}>
							<div
								style={{
									display: "grid",
									gridTemplateColumns: "repeat(3, 1fr)",
									gap: GRID_GAP,
									alignItems: "stretch",
								}}>
								{filtered.map((img) => {
									const active = selectedUrl === img.url;
									return (
										<button key={img.url} onClick={() => setSelectedUrl(img.url)} style={{ ...styles.thumbBtn, ...(active ? styles.thumbActive : {}) }} title={img.label || img.url}>
											<img src={img.preview} alt={img.label || "image"} style={styles.thumbImg} />
											<div style={styles.thumbLabel}>{img.label || img.url}</div>
										</button>
									);
								})}
								{filtered.length === 0 && <div style={{ color: "#6b7280", fontSize: 14, padding: 8, gridColumn: "1 / -1" }}>No images found.</div>}
							</div>
						</div>
					</div>
				) : (
					<div style={{ display: "grid", gap: 12 }}>
						<div
							onDragEnter={(e) => {
								e.preventDefault();
								setDragging(true);
							}}
							onDragOver={(e) => {
								e.preventDefault();
								setDragging(true);
							}}
							onDragLeave={(e) => {
								e.preventDefault();
								setDragging(false);
							}}
							onDrop={onDrop}
							role="button"
							tabIndex={0}
							onClick={() => inputRef.current?.click()}
							onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
							style={{
								...styles.dropZone,
								...(dragging ? styles.dropZoneActive : {}),
								...(filePreview ? styles.dropZoneWithImage : {}),
							}}
							title="Click to browse or drop an image">
							{filePreview ? (
								<img src={filePreview} alt="Preview" style={styles.dropImage} />
							) : (
								<div style={styles.dropInner}>
									<div style={styles.bigPlus}>+</div>
									<div style={{ color: "#6b7280" }}>Click to browse or drop an image</div>
								</div>
							)}
						</div>

						<input type="file" accept="image/*" ref={inputRef} style={{ display: "none" }} onChange={(e) => takeFiles(e.target.files)} />
					</div>
				)}

				<footer style={styles.footer}>
					<button style={styles.secondaryBtn} onClick={onClose}>
						Cancel
					</button>
					<button style={styles.primaryBtn} onClick={confirm} disabled={(mode === "existing" && !selectedUrl) || (mode === "upload" && !file)}>
						Use this image
					</button>
				</footer>
			</div>
		</div>
	);
}

const styles = {
	backdrop: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)", display: "grid", placeItems: "center", zIndex: 50 },
	modal: { width: "min(640px, 95vw)", background: "#fff", borderRadius: 12, border: "1px solid #e5e7eb", padding: 16, display: "grid", gap: 12, maxHeight: "85vh", overflow: "auto" },
	header: { display: "flex", alignItems: "center", justifyContent: "space-between" },
	iconBtn: { border: "none", background: "transparent", cursor: "pointer", fontSize: 18, lineHeight: 1, padding: 6 },
	tabBar: { display: "flex", gap: 8 },
	tabBtn: { padding: "8px 12px", borderRadius: 8, border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer" },
	tabActive: { borderColor: "#2563eb", boxShadow: "inset 0 0 0 1px #2563eb" },
	input: { padding: "8px 10px", borderRadius: 8, border: "1px solid #e5e7eb" },

	thumbBtn: {
		display: "grid",
		gridTemplateRows: `${THUMB}px auto`,
		gap: 6,
		padding: 8,
		borderRadius: 10,
		border: "1px solid #e5e7eb",
		background: "#fff",
		cursor: "pointer",
		textAlign: "left",
		boxSizing: "border-box",
	},
	thumbActive: { borderColor: "#2563eb", boxShadow: "inset 0 0 0 1px #2563eb", background: "#f8fafc" },
	thumbImg: { width: "100%", height: THUMB, objectFit: "cover", borderRadius: 8 },
	thumbLabel: {
		fontSize: 12,
		lineHeight: "18px",
		color: "#4b5563",
		overflow: "hidden",
		textOverflow: "ellipsis",
		whiteSpace: "nowrap",
	},

	footer: { display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 4 },

	dropZone: {
		border: "2px dashed #d1d5db",
		borderRadius: 12,
		minHeight: 200,
		maxHeight: 360,
		display: "flex",
		alignItems: "center",
		justifyContent: "center",
		cursor: "pointer",
		background: "#fafafa",
		transition: "border-color 120ms, background 120ms",
		padding: 8,
		overflow: "hidden",
	},
	dropZoneActive: { borderColor: "#2563eb", background: "#f8fafc" },
	dropZoneWithImage: { padding: 0, background: "#fff", borderColor: "#e5e7eb" },
	dropInner: { display: "grid", justifyItems: "center", gap: 6, userSelect: "none" },
	bigPlus: { fontSize: 48, lineHeight: 1, color: "#9ca3af" },
	dropImage: {
		maxWidth: "100%",
		maxHeight: "100%",
		width: "auto",
		height: "auto",
		display: "block",
		objectFit: "contain",
	},

	primaryBtn: { padding: "8px 12px", borderRadius: 8, border: "1px solid #2563eb", background: "#2563eb", color: "#fff", cursor: "pointer" },
	secondaryBtn: { padding: "8px 12px", borderRadius: 8, border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer" },
};
