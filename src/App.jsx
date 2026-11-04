// Component gốc: bọc dữ liệu dùng chung + điều hướng trang (sổ tay React mục 11)
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "./hooks/useLanguage.jsx";
import { AccountProvider } from "./hooks/useAccount.jsx";
import { TradingProvider } from "./hooks/useTrading.jsx";
import Header from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";
import RiskBar from "./components/RiskBar.jsx";
import ScrollToTop from "./components/ScrollToTop.jsx";
import Home from "./pages/Home.jsx";
import Trade from "./pages/Trade.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import NotFound from "./pages/NotFound.jsx";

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
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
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
