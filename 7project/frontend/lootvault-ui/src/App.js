import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./js/AuthContext";
import { ProtectedRoute } from "./js/ProtectedRoute";
import Header from "./components/Header";
import Home from "./pages/Home";
import Cart from "./pages/Cart";
import Admin from "./pages/Admin";
import User from "./pages/User";
import Product from "./pages/Product";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Success from "./pages/Success";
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
          <Route path="/user" element={<User />} />
          <Route path="/success" element={<Success />} />
          <Route path="/admin"
            element={
              <ProtectedRoute allowedRoles={["Admin"]}>
                <Admin />
              </ProtectedRoute>
            }
          />
          <Route path="/product/:productName" element={<Product />} />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  );
}

export default App;
