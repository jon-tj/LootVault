import { useContext } from "react";
import { Link } from "react-router-dom"; // for navigation
import { AuthContext } from "../js/AuthContext";

const Header = () => {
  const { user, token, logout } = useContext(AuthContext);
  const username = user?.email?.split("@")[0];
  const admin = user?.roles.includes("Admin");

  return (
    <header style={styles.header} className="noselect">
      <Link style={styles.link} to="/">
        <h1 style={styles.title}>Loot Vault</h1>
      </Link>

      <nav style={styles.nav}>
        <Link style={styles.link} to="/">Home</Link>
        <Link style={styles.link} to="/cart">Cart</Link>

        {username && (!admin) && (
          <Link style={styles.link} to="/user">{username}</Link>
        )}

        {admin && (
          <>
            <Link style={styles.link} to="/admin/dashboard">Admin</Link>
            <a style={styles.link} href="/grafana" target="_blank">Grafana</a>
          </>
        )}

        {username ? (
          <Link onClick={logout} style={styles.link}>Logout</Link>
        ) : (
          <Link style={styles.link} to="/login">Login</Link>
        )}
      </nav>
    </header>
  );
};

const styles = {
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "10px 20px",
    backgroundColor: "#222",
    color: "white"
  },
  title: {
    margin: 0,
    fontSize: "1.8rem"
  },
  nav: {
    display: "flex",
    gap: "15px"
  },
  link: {
    color: "white",
    textDecoration: "none",
    fontWeight: "bold"
  }
};

export default Header;
