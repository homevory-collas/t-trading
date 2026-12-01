// Component gốc: bọc dữ liệu dùng chung + điều hướng trang (sổ tay React mục 11)
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { LanguageProvider } from "./hooks/useLanguage.jsx";
import { AccountProvider, useAccount } from "./hooks/useAccount.jsx";
import { TradingProvider } from "./hooks/useTrading.jsx";
import Header from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";
import RiskBar from "./components/RiskBar.jsx";
import ScrollToTop from "./components/ScrollToTop.jsx";
import Home from "./pages/Home.jsx";
import Trade from "./pages/Trade.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Wallet from "./pages/Wallet.jsx";
import NotFound from "./pages/NotFound.jsx";
import AdminLayout from "./views/admin/AdminLayout.jsx";
import AdminDashboard from "./views/admin/AdminDashboard.jsx";
import AdminForexAnalytics from "./views/admin/AdminForexAnalytics.jsx";
import AdminMt5Analytics from "./views/admin/AdminMt5Analytics.jsx";
import AdminUsers from "./views/admin/AdminUsers.jsx";
import AdminTraffic from "./views/admin/AdminTraffic.jsx";
import AdminSecurity from "./views/admin/AdminSecurity.jsx";
import AdminAgents from "./views/admin/AdminAgents.jsx";

function AdminRoute({ children }) {
  const { user } = useAccount();
  if (!user || user.role !== "admin") {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function App() {
  return (
    <LanguageProvider>
      <AccountProvider>
        <TradingProvider>
          <BrowserRouter>
            <ScrollToTop />
            <Header />
            <main>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/trade" element={<Trade />} />
                <Route path="/wallet" element={<Wallet />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route
                  path="/admin/*"
                  element={
                    <AdminRoute>
                      <AdminLayout>
                        <Routes>
                          <Route path="/" element={<AdminDashboard />} />
                          <Route path="forex" element={<AdminForexAnalytics />} />
                          <Route path="mt5" element={<AdminMt5Analytics />} />
                          <Route path="users" element={<AdminUsers />} />
                          <Route path="traffic" element={<AdminTraffic />} />
                          <Route path="security" element={<AdminSecurity />} />
                          <Route path="agents" element={<AdminAgents />} />
                        </Routes>
                      </AdminLayout>
                    </AdminRoute>
                  }
                />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
            <Footer />
            <RiskBar />
          </BrowserRouter>
        </TradingProvider>
      </AccountProvider>
    </LanguageProvider>
  );
}

export default App;
