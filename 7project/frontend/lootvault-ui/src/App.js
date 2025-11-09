import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./js/AuthContext";
import { ProtectedRoute } from "./js/ProtectedRoute";
import Header from "./components/Header";
import Home from "./pages/Home";
import Cart from "./pages/Cart";
import AdminProducts from "./pages/AdminProducts";
import AdminDashboard from "./pages/AdminDashboard";
import AdminCampaigns from "./pages/AdminCampaigns";
import AdminMetrics from "./pages/AdminMetrics";
import AdminSwagger from "./pages/AdminSwagger";
import AdminUsers from "./pages/AdminUsers";
import User from "./pages/User";
import OrderPage from "./pages/Order";
import Product from "./pages/Product";
import EditProduct from "./pages/EditProduct";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Success from "./pages/Success";
import ChatBot from "./components/ChatBot";
import PageviewTracker from "./components/PageviewTracker";
import VerifyEmail from "./pages/VerifyEmail";
import { ErrorBoundary } from "./components/ErrorBoundary";
import ErrorPage from "./components/ErrorPage";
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
					<Route
						path="/admin/products"
						element={
							<ProtectedRoute allowedRoles={["Admin"]}>
								<AdminProducts />
							</ProtectedRoute>
						}
					/>

					<Route
						path="/admin/dashboard"
						element={
							<ProtectedRoute allowedRoles={["Admin"]}>
								<AdminDashboard />
							</ProtectedRoute>
						}
					/>

					<Route
						path="/admin/metrics"
						element={
							<ProtectedRoute allowedRoles={["Admin"]}>
								<AdminMetrics />
							</ProtectedRoute>
						}
					/>

					<Route
						path="/admin/campaigns"
						element={
							<ProtectedRoute allowedRoles={["Admin"]}>
								<AdminCampaigns />
							</ProtectedRoute>
						}
					/>

					<Route
						path="/admin/swagger"
						element={
							<ProtectedRoute allowedRoles={["Admin"]}>
								<AdminSwagger />
							</ProtectedRoute>
						}
					/>

					<Route
						path="/admin/users"
						element={
							<ProtectedRoute allowedRoles={["Admin"]}>
								<AdminUsers />
							</ProtectedRoute>
						}
					/>

					<Route path="/product/:productName" element={<Product />} />
					<Route path="/chatbot" element={<ChatBot />} />

					<Route path="/product/:productName/edit" element={<EditProduct />} />
					<Route path="/order/:id" element={<OrderPage />} />

					<Route path="/verify-email" element={<VerifyEmail />} />

					<Route path="*" element={<ErrorPage statusCode={404} />} />
				</Routes>
			</main>
			<ChatBot />
		</div>
	);
}

function App() {
	return (
		<>
			<AuthProvider>
				<Router>
					<PageviewTracker />
					<ErrorBoundary>
						<AppContent />
					</ErrorBoundary>
				</Router>
			</AuthProvider>
		</>
	);
}

export default App;
