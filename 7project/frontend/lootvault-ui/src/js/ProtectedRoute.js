import { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "./AuthContext";

export const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { user, token } = useContext(AuthContext);

  if (token && user === null) {
    // console.log("Still loading user...");
    return <div>Loading...</div>;
  }

  if (!token || user === null) {
    console.log("Not logged in, redirecting to /login");
    return <Navigate to="/login" replace />;
  }

  const roles = Array.isArray(user.roles) ? user.roles : [];
  const hasAccess = allowedRoles.length === 0 || allowedRoles.some((r) => roles.includes(r));

  return hasAccess ? children : <Navigate to="/" replace />;
};
