import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./js/AuthContext";
import Header from "./components/Header";
import Home from "./pages/Home";
import Cart from "./pages/Cart";
import Admin from "./pages/Admin";
import Product from "./pages/Product";
import Login from "./pages/Login";
import Register from "./pages/Register";
import "./App.css";
import "./styles/Auth.css";

function AppContent() {
  return (
    <div className="app">
      <Header />

      <section className="banner">
        <h1>Welcome to LootVault</h1>
        <p>Your one-stop shop for all things gaming!</p>
      </section>

      <main className="content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/product/:productName" element={<Product />} />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
}

export default App;
