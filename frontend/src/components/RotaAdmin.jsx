import { Navigate } from "react-router-dom";
import { useAuth } from "../context/useAuth.js";

// Só deixa ver as páginas de admin a quem tem sessão com perfil ADMIN.
export default function RotaAdmin({ children }) {
  const { autenticado, eAdmin } = useAuth();

  if (!autenticado) {
    return <Navigate to="/login" replace />;
  }
  if (!eAdmin) {
    return <Navigate to="/" replace />;
  }
  return children;
}