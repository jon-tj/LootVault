import { useState, useEffect, useRef } from "react";

export const SearchBar = ({
  placeholder = "Search ...",
  onSearch,
  value,
  onChange,
  onKeyUp,
  debouncedSearch = false, // new prop
  debounceTime = 300, // milliseconds
}) => {
  const styles = {
    container: {
      display: "flex",
      alignItems: "center",
      borderRadius: "25px",
      overflow: "hidden",
      boxShadow: "0 2px 5px rgba(0,0,0,0.1)",
      backgroundColor: "#fff",
      width: "100%",
      maxWidth: "400px",
    },
    input: {
      flex: 1,
      padding: "10px 15px",
      border: "none",
      outline: "none",
      fontSize: "16px",
      borderRadius: "25px 0 0 25px",
    },
    button: {
        borderRadius: 0
    }
  };

  const [internalValue, setInternalValue] = useState(value || "");
  const debounceRef = useRef(null);

  // Sync external value changes
  useEffect(() => {
    setInternalValue(value || "");
  }, [value]);

  const handleChange = (val) => {
    setInternalValue(val);
    onChange && onChange(val);

    if (debouncedSearch && onSearch) {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        onSearch(val);
      }, debounceTime);
    }
  };

  const handleKeyUp = (e) => {
    if (onKeyUp) onKeyUp(e);
    if (!debouncedSearch && e.key === "Enter" && onSearch) {
      onSearch(internalValue);
    }
  };

  const handleClick = () => {
    if (onSearch) onSearch(internalValue);
  };

  return (
    <div style={styles.container}>
      <input
        type="text"
        placeholder={placeholder}
        value={internalValue}
        onChange={(e) => handleChange(e.target.value)}
        onKeyUp={handleKeyUp}
        style={styles.input}
      />
      <button className="b-primary" style={styles.button} onClick={handleClick}>
        Search
      </button>
    </div>
  );
};
