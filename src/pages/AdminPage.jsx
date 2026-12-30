import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  Cloud,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderOpen,
  LayoutTemplate,
  Lock,
  LogOut,
  Navigation,
  Palette,
  Redo2,
  Settings,
  ShoppingBag,
  Undo2,
} from "lucide-react";
import { useSite } from "../context/SiteContext";
import PageBuilderTab from "../components/admin/PageBuilderTab";
import PostsTab from "../components/admin/PostsTab";
import PagesNavTab from "../components/admin/PagesNavTab";
import MediaLibraryTab from "../components/admin/MediaLibraryTab";
import ThemeFontsTab from "../components/admin/ThemeFontsTab";
import IdentityBackupTab from "../components/admin/IdentityBackupTab";
import OrdersSubscribersTab from "../components/admin/OrdersSubscribersTab";
import Header from "../components/Header";
import HomePage from "./HomePage";
import Footer from "../components/Footer";

const TABS = [
  { id: "builder", label: "Page Builder", icon: LayoutTemplate },
  { id: "posts", label: "Posts / Stories", icon: FileText },
  { id: "orders", label: "Orders & Subs", icon: ShoppingBag },
  { id: "pages", label: "Pages & Nav", icon: Navigation },
  { id: "media", label: "Media Library", icon: FolderOpen },
  { id: "theme", label: "Fonts & Theme", icon: Palette },
  { id: "identity", label: "Brand & Account", icon: Settings },
];

export default function AdminPage() {
  const {
    site,
    hydrated,
    backendConnected,
    saveStatus,
    adminAuth,
    loginAdmin,
    logoutAdmin,
    canUndo,
    canRedo,
    undo,
    redo,
  } = useSite();
  const [params] = useSearchParams();
  const [tab, setTab] = useState(params.get("tab") || "builder");
  const [showLivePreview, setShowLivePreview] = useState(false);

  // Login form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState("");

  if (!hydrated || !adminAuth.checked) {
    return (
      <div className="min-h-screen bg-[#f5f4f1] flex items-center justify-center font-sans text-xs text-zinc-500">
        Loading Admin Studio...
      </div>
    );
  }

  // Require real backend admin sign-in
  if (!adminAuth.isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#faf3f7] flex items-center justify-center p-6 font-sans">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setLoginBusy(true);
            setLoginError("");
            try {
              await loginAdmin(email.trim(), password);
              setPassword("");
            } catch (err) {
              setLoginError(err.message || "Invalid email or password.");
            } finally {
              setLoginBusy(false);
            }
          }}
          className="bg-white border border-pink-100 rounded-xl shadow-lg p-8 max-w-sm w-full space-y-4"
        >
          <div className="text-center space-y-1">
            <div className="w-11 h-11 rounded-full bg-pink-50 text-[#64384f] flex items-center justify-center mx-auto mb-2">
              <Lock size={20} />
            </div>
            <h1 className="font-serif text-3xl text-[#15070c]">Admin Sign In</h1>
            <p className="text-xs text-zinc-500">
              Sign in to manage {site.brand?.name}, posts, theme, orders &amp; subscribers.
            </p>
          </div>

          {!backendConnected && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-lg p-3 text-[11px]">
              Backend server is not reachable yet. Start it with <code>npm run server</code> (or deploy to your host).
            </div>
          )}

          {loginError && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-2.5 text-xs text-center">
              {loginError}
            </div>
          )}

          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
              Admin Email
            </label>
            <input
              type="email"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="thedixaclubofficial@gmail.com"
              className="w-full border border-zinc-300 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-[#64384f]"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full border border-zinc-300 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-[#64384f]"
            />
          </div>

          <button
            type="submit"
            disabled={loginBusy}
            className="w-full py-3 bg-[#64384f] text-white rounded-lg text-xs uppercase tracking-wider font-semibold hover:bg-[#db5c9d] disabled:opacity-60 transition-colors"
          >
            {loginBusy ? "Signing In..." : "Sign In"}
          </button>

          <Link to="/" className="block text-center text-xs text-zinc-500 hover:text-zinc-900 pt-1">
            ← Back to Website
          </Link>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f3f0] text-zinc-900 flex flex-col font-sans">
      {/* Top Studio Bar */}
      <header className="h-14 bg-[#1a0b14] text-white px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-40">
        <div className="flex items-center gap-3 min-w-0">
          <Link to="/" className="font-serif text-xl leading-none truncate hover:text-pink-300 transition-colors">
            {site.brand?.name}
          </Link>
          <span className="hidden sm:inline-block text-[9px] uppercase tracking-[2px] bg-white/15 px-2 py-0.5 rounded text-pink-300">
            Admin Studio
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Save status */}
          <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] text-zinc-300 pr-2 border-r border-white/15">
            {backendConnected ? <Cloud size={13} className="text-pink-300" /> : null}
            <CheckCircle2
              size={13}
              className={
                saveStatus === "saving"
                  ? "text-amber-400 animate-pulse"
                  : saveStatus === "error"
                    ? "text-red-400"
                    : "text-emerald-400"
              }
            />
            {saveStatus === "saving" ? "Saving..." : saveStatus === "error" ? "Sync Error" : "Saved Live"}
          </span>

          <button type="button" disabled={!canUndo} onClick={undo} title="Undo" className="p-1.5 rounded hover:bg-white/10 disabled:opacity-30">
            <Undo2 size={15} />
          </button>
          <button type="button" disabled={!canRedo} onClick={redo} title="Redo" className="p-1.5 rounded hover:bg-white/10 disabled:opacity-30">
            <Redo2 size={15} />
          </button>

          <button
            type="button"
            onClick={() => setShowLivePreview((v) => !v)}
            className={`hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-[11px] border transition-colors ${
              showLivePreview ? "bg-pink-300 text-black border-pink-300 font-medium" : "border-white/25 text-white hover:bg-white/10"
            }`}
          >
            {showLivePreview ? <EyeOff size={13} /> : <Eye size={13} />}
            <span>{showLivePreview ? "Hide Preview" : "Live Preview"}</span>
          </button>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-black rounded text-[11px] font-medium hover:bg-pink-200 transition-colors"
          >
            <ExternalLink size={12} />
            <span className="hidden sm:inline">View Site</span>
          </Link>

          <button
            type="button"
            onClick={logoutAdmin}
            title={`Sign out (${adminAuth.email})`}
            className="p-1.5 rounded text-zinc-300 hover:bg-white/10 hover:text-white"
          >
            <LogOut size={15} />
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Sidebar */}
        <aside className="lg:w-56 shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-zinc-200 p-2 sm:p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {TABS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded text-xs font-medium whitespace-nowrap transition-colors ${
                  active ? "bg-[#64384f] text-white" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                }`}
              >
                <item.icon size={15} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 flex min-w-0">
          <div className={`flex-1 p-4 sm:p-6 overflow-y-auto studio-scroll ${showLivePreview ? "lg:w-[56%]" : "w-full"}`}>
            {tab === "builder" && <PageBuilderTab />}
            {tab === "posts" && <PostsTab initialEditId={params.get("edit")} />}
            {tab === "orders" && <OrdersSubscribersTab />}
            {tab === "pages" && <PagesNavTab />}
            {tab === "media" && <MediaLibraryTab />}
            {tab === "theme" && <ThemeFontsTab />}
            {tab === "identity" && <IdentityBackupTab />}
          </div>

          {showLivePreview && (
            <div className="hidden lg:flex flex-col w-[44%] border-l border-zinc-300 bg-white max-h-[calc(100vh-3.5rem)] sticky top-14">
              <div className="px-3 py-2 bg-zinc-100 border-b border-zinc-200 flex items-center justify-between text-[11px] text-zinc-600">
                <span className="font-medium">Live Homepage Preview</span>
                <span className="text-[10px]">Auto-syncs to server</span>
              </div>
              <div className="flex-1 overflow-auto studio-scroll">
                <div className="origin-top-left" style={{ width: "160%", transform: "scale(0.625)" }}>
                  <Header />
                  <HomePage />
                  <Footer />
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
