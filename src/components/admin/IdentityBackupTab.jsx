import React, { useRef, useState } from "react";
import { Download, Image as ImageIcon, Lock, RotateCcw, Upload, Check } from "lucide-react";
import { useSite } from "../../context/SiteContext";
import { exportSiteJson } from "../../lib/storage";
import ImageEditorModal from "../ImageEditorModal";

import { changeAdminPassword } from "../../lib/api";

export default function IdentityBackupTab() {
  const { site, updateSite, importData, resetAll, adminAuth, updateAdminSession } = useSite();
  const [editingLogo, setEditingLogo] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [acctForm, setAcctForm] = useState({ newEmail: "", currentPassword: "", newPassword: "" });
  const [acctMsg, setAcctMsg] = useState("");
  const [acctErr, setAcctErr] = useState("");
  const importRef = useRef(null);
  const b = site.brand || {};
  const s = b.socials || {};

  const patchBrand = (patch) => updateSite((p) => ({ ...p, brand: { ...p.brand, ...patch } }));
  const patchSocial = (key, val) =>
    updateSite((p) => ({ ...p, brand: { ...p.brand, socials: { ...(p.brand?.socials || {}), [key]: val } } }));

  const handleImport = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        importData(parsed);
        setStatusMsg("Backup imported successfully!");
        setTimeout(() => setStatusMsg(""), 3000);
      } catch (err) {
        setStatusMsg(`Import failed: ${err.message}`);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 font-sans text-xs">
      {statusMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded flex items-center gap-2">
          <Check size={14} /> {statusMsg}
        </div>
      )}

      {/* Brand Identity */}
      <div className="bg-white border border-zinc-200 rounded p-5 space-y-4">
        <h3 className="text-sm font-semibold not-italic font-sans">Brand &amp; Person Identity</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Website / Brand Title" value={b.name} onChange={(v) => patchBrand({ name: v })} />
          <Input label="Person / Author Name" value={b.ownerName} onChange={(v) => patchBrand({ ownerName: v })} />
          <Input label="Masthead Tagline" value={b.tagline} onChange={(v) => patchBrand({ tagline: v })} />
          <Input label="Location" value={b.location} onChange={(v) => patchBrand({ location: v })} />
          <Input label="Contact Email" value={b.email} onChange={(v) => patchBrand({ email: v })} />
          <Input label="Instagram Handle (e.g. @name)" value={b.instagramHandle} onChange={(v) => patchBrand({ instagramHandle: v })} />
        </div>
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Footer / Author Bio</label>
          <textarea rows={2} value={b.bio || ""} onChange={(e) => patchBrand({ bio: e.target.value })} className="w-full border border-zinc-200 rounded px-3 py-2 outline-none focus:border-zinc-900" />
        </div>
        <Input label="Copyright Line" value={b.copyright} onChange={(v) => patchBrand({ copyright: v })} />

        {/* Logo Mode */}
        <div className="pt-3 border-t border-zinc-100 space-y-3">
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Header Masthead Style:</span>
            {["dixa", "wordmark", "image"].map((mode) => (
              <label key={mode} className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  checked={(b.logoMode || "dixa") === mode}
                  onChange={() => patchBrand({ logoMode: mode })}
                  className="accent-zinc-900"
                />
                {mode === "dixa"
                  ? "DIXA Arched 3D Pink"
                  : mode === "wordmark"
                    ? "Classic Editorial Wordmark"
                    : "Custom Logo Image"}
              </label>
            ))}
          </div>
          {b.logoMode === "image" && (
            <div className="flex items-center gap-4">
              {b.logoImage?.src && (
                <img src={b.logoImage.src} alt="Logo preview" className="h-14 w-auto object-contain border border-zinc-200 p-1 rounded bg-white" />
              )}
              <button
                type="button"
                onClick={() => setEditingLogo(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-zinc-900 text-white rounded hover:bg-zinc-700"
              >
                <ImageIcon size={13} /> Upload / Replace Logo Image
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Social Links */}
      <div className="bg-white border border-zinc-200 rounded p-5 space-y-4">
        <h3 className="text-sm font-semibold not-italic font-sans">Social Profiles</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Instagram URL" value={s.instagram} onChange={(v) => { patchSocial("instagram", v); patchBrand({ instagramUrl: v }); }} />
          <Input label="Pinterest URL" value={s.pinterest} onChange={(v) => patchSocial("pinterest", v)} />
          <Input label="Facebook URL" value={s.facebook} onChange={(v) => patchSocial("facebook", v)} />
          <Input label="YouTube URL" value={s.youtube} onChange={(v) => patchSocial("youtube", v)} />
        </div>
      </div>

      {/* Admin Account (Server Auth) */}
      <div className="bg-white border border-zinc-200 rounded p-5 space-y-3">
        <h3 className="text-sm font-semibold not-italic font-sans flex items-center gap-2">
          <Lock size={14} /> Admin Login Account ({adminAuth.email || "Signed in"})
        </h3>
        <p className="text-[11px] text-zinc-500">
          Update the owner&rsquo;s admin email or password directly in the server database (bcrypt hashed).
        </p>
        {acctMsg && <div className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded">{acctMsg}</div>}
        {acctErr && <div className="text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded">{acctErr}</div>}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setAcctMsg("");
            setAcctErr("");
            try {
              const res = await changeAdminPassword(acctForm, adminAuth.token);
              updateAdminSession(res.token, res.email);
              setAcctForm({ newEmail: "", currentPassword: "", newPassword: "" });
              setAcctMsg("Admin login updated successfully!");
            } catch (err) {
              setAcctErr(err.message || "Could not update password.");
            }
          }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
        >
          <Input
            label="New Email (optional)"
            value={acctForm.newEmail}
            onChange={(v) => setAcctForm((p) => ({ ...p, newEmail: v }))}
          />
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">Current Password *</label>
            <input
              type="password"
              required
              value={acctForm.currentPassword}
              onChange={(e) => setAcctForm((p) => ({ ...p, currentPassword: e.target.value }))}
              className="w-full border border-zinc-200 rounded px-3 py-2 outline-none focus:border-zinc-900"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">New Password (8+ chars) *</label>
            <input
              type="password"
              required
              minLength={8}
              value={acctForm.newPassword}
              onChange={(e) => setAcctForm((p) => ({ ...p, newPassword: e.target.value }))}
              className="w-full border border-zinc-200 rounded px-3 py-2 outline-none focus:border-zinc-900"
            />
          </div>
          <button
            type="submit"
            className="sm:col-span-3 w-fit px-4 py-2 bg-zinc-900 text-white rounded hover:bg-[#64384f] transition-colors font-medium"
          >
            Update Admin Credentials
          </button>
        </form>
      </div>

      {/* Backup & Restore */}
      <div className="bg-white border border-zinc-200 rounded p-5 space-y-4">
        <h3 className="text-sm font-semibold not-italic font-sans">Backup, Export &amp; Reset</h3>
        <p className="text-[11px] text-zinc-500">
          All changes, uploaded pictures, custom fonts, pages, and posts auto-save inside your browser&rsquo;s <strong>IndexedDB</strong>. Export a JSON backup anytime to move to another computer or keep a safe copy.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => exportSiteJson(site)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-zinc-900 text-white rounded hover:bg-amber-400 hover:text-black transition-colors font-medium"
          >
            <Download size={14} /> Export Site Backup (.json)
          </button>
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-zinc-300 rounded hover:border-zinc-900 font-medium"
          >
            <Upload size={14} /> Import Backup (.json)
          </button>
          <input ref={importRef} type="file" accept="application/json" className="hidden" onChange={(e) => handleImport(e.target.files?.[0])} />
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Reset the entire site (all edits, posts, custom fonts & images) back to defaults?")) {
                resetAll();
                setStatusMsg("Site reset to defaults.");
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-red-200 text-red-600 rounded hover:bg-red-50 ml-auto"
          >
            <RotateCcw size={14} /> Reset to Defaults
          </button>
        </div>
      </div>

      {editingLogo && (
        <ImageEditorModal
          title="Upload / Adjust Logo Image"
          image={b.logoImage}
          showLayoutControls
          onSave={(img) => patchBrand({ logoImage: img, logoMode: "image" })}
          onClose={() => setEditingLogo(false)}
        />
      )}
    </div>
  );
}

function Input({ label, value, onChange }) {
  return (
    <div>
      <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">{label}</label>
      <input
        type="text"
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-zinc-200 rounded px-3 py-2 outline-none focus:border-zinc-900"
      />
    </div>
  );
}
