import React, { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { SiteProvider, useSite } from "./context/SiteContext";
import Header from "./components/Header";
import Footer from "./components/Footer";
import HomePage from "./pages/HomePage";
import CategoryPage from "./pages/CategoryPage";
import PostsPage from "./pages/PostsPage";
import PostPage from "./pages/PostPage";
import AboutPage from "./pages/AboutPage";
import ContactPage from "./pages/ContactPage";
import SubscriptionPage from "./pages/SubscriptionPage";
import CustomPage from "./pages/CustomPage";
import AdminPage from "./pages/AdminPage";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

function PublicLayout({ children }) {
  const { site } = useSite();
  const { pathname } = useLocation();
  const tex = site.theme?.backgroundTexture || "blush-silk";
  const sideBorder = site.theme?.sideBorder || "pink-leopard";
  const hasBorders = sideBorder !== "none";

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-bg)] text-[var(--color-ink)] relative">
      <div className={`site-texture-layer texture-${tex}`} aria-hidden="true" />
      {hasBorders && (
        <>
          <div className={`side-border-strip side-border-left side-border-${sideBorder}`} aria-hidden="true" />
          <div className={`side-border-strip side-border-right side-border-${sideBorder}`} aria-hidden="true" />
        </>
      )}
      <div className={`relative z-10 min-h-screen flex flex-col ${hasBorders ? "with-side-borders" : ""}`}>
        <Header />
        <main key={pathname} className="flex-1 page-enter">
          {children}
        </main>
        <Footer />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <SiteProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/" element={<PublicLayout><HomePage /></PublicLayout>} />
          <Route path="/category/:slug" element={<PublicLayout><CategoryPage /></PublicLayout>} />
          <Route path="/posts" element={<PublicLayout><PostsPage /></PublicLayout>} />
          <Route path="/post/:slug" element={<PublicLayout><PostPage /></PublicLayout>} />
          <Route path="/about" element={<PublicLayout><AboutPage /></PublicLayout>} />
          <Route path="/contact" element={<PublicLayout><ContactPage /></PublicLayout>} />
          <Route path="/subscription" element={<PublicLayout><SubscriptionPage /></PublicLayout>} />
          <Route path="/page/:slug" element={<PublicLayout><CustomPage /></PublicLayout>} />
          <Route path="*" element={<PublicLayout><HomePage /></PublicLayout>} />
        </Routes>
      </BrowserRouter>
    </SiteProvider>
  );
}
