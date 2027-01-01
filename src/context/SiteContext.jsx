import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { DEFAULT_SITE_DATA } from "../data/defaultSite";
import { applyThemeToDocument } from "../lib/googleFonts";
import { clearSiteData, loadSiteData, saveSiteData } from "../lib/storage";
import {
  adminLogin,
  adminMe,
  fetchMembershipMe,
  fetchSiteRemote,
  getAdminToken,
  saveSiteRemote,
  setAdminToken,
  setMemberToken,
} from "../lib/api";
import { moveItem, uid } from "../lib/types";

const SiteContext = createContext(null);

const MAX_HISTORY = 25;
const SYNC_CHANNEL = "dixa_site_sync_v1";

function mergeWithDefaults(stored) {
  if (!stored || typeof stored !== "object" || !stored.brand) return DEFAULT_SITE_DATA;
  const nextBrand = { ...DEFAULT_SITE_DATA.brand, ...(stored.brand || {}) };
  if (nextBrand.email === "hello@dixadiaries.com" || nextBrand.email === "thedixaclub.official@gmail.com") {
    nextBrand.email = "thedixaclubofficial@gmail.com";
  }
  const nextContact = { ...DEFAULT_SITE_DATA.contactPage, ...(stored.contactPage || {}) };
  if (nextContact.email === "hello@dixadiaries.com" || nextContact.email === "thedixaclub.official@gmail.com") {
    nextContact.email = "thedixaclubofficial@gmail.com";
  }
  if (nextBrand.tagline === "Luxury · Style · Lifestyle Journal") {
    nextBrand.tagline = "Luxury · Style · Lifestyle Posts";
  }
  if (nextBrand.bio?.includes("editorial journal")) {
    nextBrand.bio = nextBrand.bio.replace("editorial journal", "editorial space");
  }
  const nextAbout = { ...DEFAULT_SITE_DATA.aboutPage, ...(stored.aboutPage || {}) };
  if (Array.isArray(nextAbout.paragraphs)) {
    nextAbout.paragraphs = nextAbout.paragraphs.map((p) =>
      p.replace("I started this journal to celebrate", "I started sharing posts here to celebrate")
    );
  }
  const cleanedHomeSections = (stored.homeSections || DEFAULT_SITE_DATA.homeSections).filter(
    (s) => s.type !== "moodboard"
  );
  const nextSub = { ...DEFAULT_SITE_DATA.subscriptionPage, ...(stored.subscriptionPage || {}) };
  const hasOldSeedPlans =
    Array.isArray(nextSub.plans) &&
    nextSub.plans.some((pl) => pl.id === "plan-free" || pl.id === "plan-vip");
  if (nextSub.currency === "$" || hasOldSeedPlans) {
    nextSub.currency = "₹";
    nextSub.plans = DEFAULT_SITE_DATA.subscriptionPage.plans;
  }
  if (Array.isArray(nextSub.trustBadges)) {
    nextSub.trustBadges = nextSub.trustBadges.map((b) =>
      b === "UPI, Cards & Netbanking" ? "UPI QR payment only" : b
    );
  }
  if (Array.isArray(nextSub.plans)) {
    nextSub.plans = nextSub.plans.map((pl) =>
      pl.ctaSubnote === "UPI, Cards & Netbanking · Cancel anytime"
        ? { ...pl, ctaSubnote: "Pay exact amount via UPI QR · Cancel anytime" }
        : pl
    );
  }
  return {
    ...DEFAULT_SITE_DATA,
    ...stored,
    homeSections: cleanedHomeSections,
    brand: nextBrand,
    theme: { ...DEFAULT_SITE_DATA.theme, ...(stored.theme || {}) },
    newsletter: { ...DEFAULT_SITE_DATA.newsletter, ...(stored.newsletter || {}) },
    subscriptionPage: nextSub,
    aboutPage: nextAbout,
    contactPage: nextContact,
    adminSettings: { passcode: "" },
    customPages: stored.customPages || [],
    customFonts: stored.customFonts || [],
    mediaLibrary: stored.mediaLibrary || DEFAULT_SITE_DATA.mediaLibrary,
  };
}

export function SiteProvider({ children }) {
  const [site, setSite] = useState(DEFAULT_SITE_DATA);
  const [hydrated, setHydrated] = useState(false);
  const [backendConnected, setBackendConnected] = useState(false);
  const [saveStatus, setSaveStatus] = useState("saved"); // "saved" | "saving" | "error"
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);

  // Admin auth state
  const [adminAuth, setAdminAuth] = useState({ checked: false, token: "", email: "", isAuthenticated: false });
  // Paid member session state
  const [member, setMember] = useState({ active: false, info: null });

  const saveTimerRef = useRef(null);
  const skipNextSaveRef = useRef(true);
  const channelRef = useRef(null);
  const fromSyncRef = useRef(false);

  // Hydrate: prefer live backend API (/api/site), fallback to IndexedDB
  useEffect(() => {
    let active = true;
    (async () => {
      let loadedFromServer = false;
      try {
        const res = await fetchSiteRemote();
        if (!active) return;
        setBackendConnected(true);
        if (res?.data && (res.data.version || 1) >= DEFAULT_SITE_DATA.version) {
          setSite(mergeWithDefaults(res.data));
          loadedFromServer = true;
        }
      } catch {
        if (active) setBackendConnected(false);
      }

      if (!loadedFromServer) {
        try {
          const stored = await loadSiteData();
          if (active && stored && (stored.version || 1) >= DEFAULT_SITE_DATA.version) {
            setSite(mergeWithDefaults(stored));
          }
        } catch {
          // ignore
        }
      }

      // Check saved Admin token
      const savedToken = getAdminToken();
      if (savedToken) {
        try {
          const me = await adminMe(savedToken);
          if (active) setAdminAuth({ checked: true, token: savedToken, email: me.admin?.email || "", isAuthenticated: true });
        } catch {
          setAdminToken("");
          if (active) setAdminAuth({ checked: true, token: "", email: "", isAuthenticated: false });
        }
      } else if (active) {
        setAdminAuth({ checked: true, token: "", email: "", isAuthenticated: false });
      }

      // Check saved Member token
      try {
        const m = await fetchMembershipMe();
        if (active && m?.active) {
          setMember({ active: true, info: m.member });
        }
      } catch {
        // ignore
      }

      if (active) {
        skipNextSaveRef.current = true;
        setHydrated(true);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  // Apply theme CSS vars & fonts
  useEffect(() => {
    applyThemeToDocument(site.theme, site.customFonts);
    if (site.brand?.name) {
      document.title = `${site.brand.name}${site.brand.tagline ? ` — ${site.brand.tagline}` : ""}`;
    }
  }, [site.theme, site.customFonts, site.brand?.name, site.brand?.tagline]);

  // Cross-tab live sync between /admin tab and public site tabs
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const ch = new BroadcastChannel(SYNC_CHANNEL);
    channelRef.current = ch;
    ch.onmessage = (event) => {
      if (event.data?.type === "SITE_UPDATED" && event.data?.payload) {
        fromSyncRef.current = true;
        setSite(event.data.payload);
      }
    };
    return () => {
      ch.close();
      channelRef.current = null;
    };
  }, []);

  // Debounced auto-save: saves to Backend SQLite (when admin signed in) + local IndexedDB
  useEffect(() => {
    if (!hydrated) return;
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }
    if (fromSyncRef.current) {
      fromSyncRef.current = false;
      return;
    }
    setSaveStatus("saving");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      try {
        await saveSiteData(site);
        if (adminAuth.isAuthenticated && adminAuth.token) {
          await saveSiteRemote(site, adminAuth.token);
        }
        setSaveStatus("saved");
        setLastSavedAt(new Date());
        channelRef.current?.postMessage({ type: "SITE_UPDATED", payload: site });
      } catch (err) {
        console.error("[AUTO-SAVE] Error:", err);
        setSaveStatus("error");
      }
    }, 450);
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [site, hydrated, adminAuth.isAuthenticated, adminAuth.token]);

  const loginAdmin = useCallback(async (email, password) => {
    const res = await adminLogin(email, password);
    setAdminToken(res.token);
    setAdminAuth({ checked: true, token: res.token, email: res.admin?.email || email, isAuthenticated: true });
    setBackendConnected(true);
    return res;
  }, []);

  const logoutAdmin = useCallback(() => {
    setAdminToken("");
    setAdminAuth({ checked: true, token: "", email: "", isAuthenticated: false });
  }, []);

  const updateAdminSession = useCallback((token, email) => {
    setAdminToken(token);
    setAdminAuth({ checked: true, token, email, isAuthenticated: true });
  }, []);

  const setMemberSession = useCallback((token, info) => {
    setMemberToken(token);
    setMember({ active: true, info });
  }, []);

  const logoutMember = useCallback(() => {
    setMemberToken("");
    setMember({ active: false, info: null });
  }, []);

  const updateSite = useCallback((updater, recordHistory = true) => {
    setSite((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      if (recordHistory) {
        setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), prev]);
        setFuture([]);
      }
      return next;
    });
  }, []);

  const undo = useCallback(() => {
    setPast((p) => {
      if (!p.length) return p;
      const previous = p[p.length - 1];
      setFuture((f) => [site, ...f.slice(0, MAX_HISTORY - 1)]);
      setSite(previous);
      return p.slice(0, -1);
    });
  }, [site]);

  const redo = useCallback(() => {
    setFuture((f) => {
      if (!f.length) return f;
      const next = f[0];
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), site]);
      setSite(next);
      return f.slice(1);
    });
  }, [site]);

  const resetAll = useCallback(async () => {
    await clearSiteData();
    setPast([]);
    setFuture([]);
    setSite(DEFAULT_SITE_DATA);
    setSaveStatus("saved");
    setLastSavedAt(new Date());
  }, []);

  const importData = useCallback((incoming) => {
    if (!incoming || typeof incoming !== "object" || !incoming.brand) {
      throw new Error("Invalid backup file format.");
    }
    updateSite(mergeWithDefaults(incoming));
  }, [updateSite]);

  const addMediaItem = useCallback((imgObj) => {
    if (!imgObj?.src) return;
    updateSite((prev) => {
      const exists = (prev.mediaLibrary || []).some((m) => m.src === imgObj.src);
      if (exists) return prev;
      return {
        ...prev,
        mediaLibrary: [{ ...imgObj, id: imgObj.id || uid("media") }, ...(prev.mediaLibrary || [])],
      };
    }, false);
  }, [updateSite]);

  const getSections = (prev, target = "home") => {
    if (target === "home") return prev.homeSections || [];
    return (prev.customPages || []).find((p) => p.id === target)?.sections || [];
  };

  const setSections = (prev, target, nextSections) => {
    if (target === "home") return { ...prev, homeSections: nextSections };
    return {
      ...prev,
      customPages: (prev.customPages || []).map((p) =>
        p.id === target ? { ...p, sections: nextSections } : p
      ),
    };
  };

  const reorderSections = useCallback((target, fromIdx, toIdx) => {
    updateSite((prev) => setSections(prev, target, moveItem(getSections(prev, target), fromIdx, toIdx)));
  }, [updateSite]);

  const updateSection = useCallback((target, sectionId, patch) => {
    updateSite((prev) =>
      setSections(
        prev,
        target,
        getSections(prev, target).map((s) =>
          s.id === sectionId ? { ...s, ...patch, data: patch.data ? { ...s.data, ...patch.data } : s.data } : s
        )
      )
    );
  }, [updateSite]);

  const addSection = useCallback((target, section) => {
    updateSite((prev) => setSections(prev, target, [...getSections(prev, target), { ...section, id: section.id || uid("sec") }]));
  }, [updateSite]);

  const removeSection = useCallback((target, sectionId) => {
    updateSite((prev) =>
      setSections(prev, target, getSections(prev, target).filter((s) => s.id !== sectionId))
    );
  }, [updateSite]);

  const duplicateSection = useCallback((target, sectionId) => {
    updateSite((prev) => {
      const list = [...getSections(prev, target)];
      const idx = list.findIndex((s) => s.id === sectionId);
      if (idx === -1) return prev;
      const copy = JSON.parse(JSON.stringify(list[idx]));
      copy.id = uid("sec");
      list.splice(idx + 1, 0, copy);
      return setSections(prev, target, list);
    });
  }, [updateSite]);

  const value = {
    site,
    hydrated,
    backendConnected,
    saveStatus,
    lastSavedAt,
    adminAuth,
    loginAdmin,
    logoutAdmin,
    updateAdminSession,
    member,
    setMemberSession,
    logoutMember,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    undo,
    redo,
    updateSite,
    resetAll,
    importData,
    addMediaItem,
    reorderSections,
    updateSection,
    addSection,
    removeSection,
    duplicateSection,
  };

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("useSite must be used inside SiteProvider");
  return ctx;
}
