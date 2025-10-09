import { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "./AuthContext";

export const ProtectedRoute = ({ children, allowedRoles }) => {
    const { user } = useContext(AuthContext);

    if (user === null) return <div>Loading...</div> // or a spinner

    return allowedRoles.some(role => user.roles.includes(role)) ? (
        children
    ) : (
        <Navigate to="/" />
    );
}

