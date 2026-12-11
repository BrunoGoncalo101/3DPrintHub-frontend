import { Routes, Route } from "react-router-dom";
import Header from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";
import Home from "./pages/HomePage.jsx";
import CatalogoPage from "./pages/CatalogoPage.jsx";
import ProductPage from "./pages/ProductPage.jsx";
import CartPage from "./pages/CartPage.jsx";
import CheckoutPage from "./pages/CheckoutPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegistoPage from "./pages/RegistoPage.jsx";
import ForgotPasswordPage from "./pages/ForgotPasswordPage.jsx";
import ResetPasswordPage from "./pages/ResetPasswordPage.jsx";
import RotaProtegida from "./components/RotaProtegida.jsx";
import MaterialsPage from "./pages/MaterialsPage.jsx";
import OrdersPage from "./pages/OrdersPage.jsx";
import OrderDetailPage from "./pages/OrderDetailPage.jsx";
import RotaAdmin from "./components/RotaAdmin.jsx";
import AdminEncomendasPage from "./pages/AdminEncomendasPage.jsx";
import AdminEncomendaPage from "./pages/AdminEncomendaPage.jsx";
import AdminFicheirosPage from "./pages/AdminFicheirosPage.jsx";
import AdminProductsPage from "./pages/AdminProductsPage.jsx";
import AdminMaterialsPage from "./pages/AdminMaterialsPage.jsx";
import AdminStatsPage from "./pages/AdminStatsPage.jsx";
import AdminStockPage from "./pages/AdminStockPage.jsx";
import AdminAuditoriaPage from "./pages/AdminAuditoriaPage.jsx";
import { useAdmin } from "./context/useAdmin.js";
import ImpressaoPage from "./pages/ImpressaoPage.jsx";
import PedidosPage from "./pages/PedidosPage.jsx";
import AdminUtilizadoresPage from "./pages/AdminUtilizadoresPage.jsx";
import AdminCategoriasPage from "./pages/AdminCategoriasPage.jsx";
import PerfilPage from "./pages/PerfilPage.jsx";
 
export default function App() {
  const { modoAdmin } = useAdmin();
 
  return (
    <>
      <Header />
 
      <main>
        <Routes>
          <Route
            path="/pedidos"
            element={
              <RotaProtegida>
                <PedidosPage />
              </RotaProtegida>
            }
          />
          <Route
            path="/impressao"
            element={
              <RotaProtegida>
                <ImpressaoPage />
              </RotaProtegida>
            }
          />
          <Route path="/" element={<Home />} />
          <Route path="/catalogo" element={<CatalogoPage />} />
          <Route path="/produtos/:id" element={<ProductPage />} />
          <Route path="/carrinho" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route
            path="/encomendas"
            element={
              <RotaProtegida>
                <OrdersPage />
              </RotaProtegida>
            }
          />
          <Route
            path="/encomendas/:numero"
            element={
              <RotaProtegida>
                <OrderDetailPage />
              </RotaProtegida>
            }
          />
          <Route
            path="/admin/encomendas"
            element={
              <RotaAdmin>
                <AdminEncomendasPage />
              </RotaAdmin>
            }
          />
          <Route
            path="/admin/encomendas/:numero"
            element={
              <RotaAdmin>
                <AdminEncomendaPage />
              </RotaAdmin>
            }
          />
          <Route
            path="/admin/ficheiros"
            element={
              <RotaAdmin>
                <AdminFicheirosPage />
              </RotaAdmin>
            }
          />
          {/* (gerir produtos) */}
          <Route
            path="/admin/produtos"
            element={
              <RotaAdmin>
                <AdminProductsPage />
              </RotaAdmin>
            }
          />
          {/* (gerir materiais e cores) */}
          <Route
            path="/admin/materiais"
            element={
              <RotaAdmin>
                <AdminMaterialsPage />
              </RotaAdmin>
            }
          />
          {/* (estatísticas) */}
          <Route
            path="/admin/estatisticas"
            element={
              <RotaAdmin>
                <AdminStatsPage />
              </RotaAdmin>
            }
          />
          {/* (consultar e repor stock) */}
          <Route
            path="/admin/stock"
            element={
              <RotaAdmin>
                <AdminStockPage />
              </RotaAdmin>
            }
          />
          {/* (registo de auditoria) */}
          <Route
            path="/admin/auditoria"
            element={
              <RotaAdmin>
                <AdminAuditoriaPage />
              </RotaAdmin>
            }
          />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/registo" element={<RegistoPage />} />
          {/* ALTERADO: o perfil só abre com sessão iniciada */}
          <Route
            path="/perfil"
            element={
              <RotaProtegida>
                <PerfilPage />
              </RotaProtegida>
            }
          />
          {/* Recuperar a palavra-passe. O endereço /reset-password é o do link que o back envia */}
          <Route path="/recuperar-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/materiais" element={<MaterialsPage />} />
          <Route path="/admin/utilizadores" element={
              <RotaAdmin>
                <AdminUtilizadoresPage />
              </RotaAdmin>
            }
          />
          <Route path="/admin/categorias" element={
    <RotaAdmin>
      <AdminCategoriasPage />
    </RotaAdmin>
  }
/>
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
 
      {/* A área de admin não tem rodapé */}
      {!modoAdmin && <Footer />}
    </>
  );
}
 