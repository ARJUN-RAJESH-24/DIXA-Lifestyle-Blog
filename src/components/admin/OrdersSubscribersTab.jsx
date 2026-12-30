import React, { useCallback, useEffect, useState } from "react";
import {
  Check,
  Download,
  IndianRupee,
  Mail,
  RefreshCw,
  ShoppingBag,
  Trash2,
  Users,
} from "lucide-react";
import { useSite } from "../../context/SiteContext";
import { deleteMessageRemote, fetchAdminOverview, updateMessageStatus } from "../../lib/api";

export default function OrdersSubscribersTab() {
  const { adminAuth } = useSite();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [subTab, setSubTab] = useState("orders"); // "orders" | "subscribers" | "newsletter" | "messages"

  const load = useCallback(async () => {
    if (!adminAuth.token) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetchAdminOverview(adminAuth.token);
      setData(res);
    } catch (err) {
      setError(err.message || "Could not load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [adminAuth.token]);

  useEffect(() => {
    load();
  }, [load]);

  const exportCsv = (rows, filename) => {
    if (!rows?.length) return;
    const keys = Object.keys(rows[0]);
    const csv = [
      keys.join(","),
      ...rows.map((r) => keys.map((k) => `"${String(r[k] ?? "").replace(/"/g, '""')}"`).join(",")),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  if (loading && !data) {
    return <div className="p-10 text-center text-xs text-zinc-500 font-sans">Loading orders &amp; subscribers...</div>;
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 p-5 rounded text-xs font-sans flex items-center justify-between">
        <span>{error}</span>
        <button type="button" onClick={load} className="px-3 py-1.5 bg-white border border-red-200 rounded">
          Retry
        </button>
      </div>
    );
  }

  const stats = data?.stats || {};
  const orders = data?.orders || [];
  const subscribers = data?.subscribers || [];
  const newsletter = data?.newsletter || [];
  const messages = data?.messages || [];

  return (
    <div className="space-y-6 font-sans text-xs">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard icon={IndianRupee} label="Total Revenue" value={`₹${Number(stats.totalRevenueInr || 0).toLocaleString("en-IN")}`} />
        <KpiCard icon={ShoppingBag} label="Paid Orders" value={stats.paidOrders || 0} />
        <KpiCard icon={Users} label="Active Members" value={stats.activeSubscribers || 0} />
        <KpiCard icon={Mail} label="Unread Messages" value={stats.unreadMessages || 0} />
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-3">
        <div className="flex flex-wrap gap-2">
          {[
            ["orders", `Payments & Orders (${orders.length})`],
            ["subscribers", `Members (${subscribers.length})`],
            ["newsletter", `Newsletter (${newsletter.length})`],
            ["messages", `Messages (${messages.length})`],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`px-3.5 py-1.5 rounded text-xs font-medium transition-colors ${
                subTab === id ? "bg-zinc-900 text-white" : "bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-500"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-zinc-200 bg-white rounded hover:border-zinc-900"
          >
            <RefreshCw size={12} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
          {subTab === "orders" && orders.length > 0 && (
            <button
              type="button"
              onClick={() => exportCsv(orders, "dixa-orders.csv")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 text-white rounded"
            >
              <Download size={12} /> Export CSV
            </button>
          )}
          {subTab === "newsletter" && newsletter.length > 0 && (
            <button
              type="button"
              onClick={() => exportCsv(newsletter, "dixa-newsletter.csv")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 text-white rounded"
            >
              <Download size={12} /> Export CSV
            </button>
          )}
        </div>
      </div>

      {/* Orders Table */}
      {subTab === "orders" && (
        <div className="bg-white border border-zinc-200 rounded overflow-x-auto">
          {orders.length === 0 ? (
            <p className="p-8 text-center text-zinc-400">No payment orders yet.</p>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="bg-zinc-50 border-b border-zinc-200 text-[10px] uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Plan</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Method</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Payment ID</th>
                  <th className="p-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-zinc-50/70">
                    <td className="p-3">
                      <div className="font-medium text-zinc-900">{o.customer_name}</div>
                      <div className="text-[11px] text-zinc-500">{o.customer_email}</div>
                    </td>
                    <td className="p-3">
                      <div className="font-medium">{o.plan_name}</div>
                      <div className="text-[10px] text-zinc-400 uppercase">{o.billing}</div>
                    </td>
                    <td className="p-3 font-medium">₹{Math.round((o.amount_paise || 0) / 100).toLocaleString("en-IN")}</td>
                    <td className="p-3 uppercase text-[10px] text-zinc-600">{o.payment_method || "—"}</td>
                    <td className="p-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-medium uppercase ${
                          o.status === "paid"
                            ? "bg-emerald-50 text-emerald-700"
                            : o.status === "failed"
                              ? "bg-red-50 text-red-700"
                              : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {o.status}
                      </span>
                    </td>
                    <td className="p-3 text-[11px] text-zinc-500 font-mono">{o.razorpay_payment_id || o.id}</td>
                    <td className="p-3 text-[11px] text-zinc-500 whitespace-nowrap">
                      {new Date(o.created_at).toLocaleDateString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Subscribers */}
      {subTab === "subscribers" && (
        <div className="bg-white border border-zinc-200 rounded overflow-x-auto">
          {subscribers.length === 0 ? (
            <p className="p-8 text-center text-zinc-400">No active members yet.</p>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="bg-zinc-50 border-b border-zinc-200 text-[10px] uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="p-3">Name</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Plan</th>
                  <th className="p-3">Billing</th>
                  <th className="p-3">Expires</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {subscribers.map((s) => (
                  <tr key={s.id}>
                    <td className="p-3 font-medium">{s.name || "—"}</td>
                    <td className="p-3 text-zinc-600">{s.email}</td>
                    <td className="p-3 font-medium">{s.plan_name}</td>
                    <td className="p-3 uppercase text-[10px]">{s.billing}</td>
                    <td className="p-3 text-[11px] text-zinc-500">
                      {s.expires_at ? new Date(s.expires_at).toLocaleDateString("en-IN") : "Never"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Newsletter */}
      {subTab === "newsletter" && (
        <div className="bg-white border border-zinc-200 rounded divide-y divide-zinc-100">
          {newsletter.length === 0 ? (
            <p className="p-8 text-center text-zinc-400">No newsletter signups yet.</p>
          ) : (
            newsletter.map((n) => (
              <div key={n.id} className="px-4 py-3 flex items-center justify-between">
                <span className="font-medium text-zinc-800">{n.email}</span>
                <span className="text-[11px] text-zinc-400">{new Date(n.created_at).toLocaleDateString("en-IN")}</span>
              </div>
            ))
          )}
        </div>
      )}

      {/* Contact Messages */}
      {subTab === "messages" && (
        <div className="space-y-3">
          {messages.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded p-8 text-center text-zinc-400">
              No contact messages yet.
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`bg-white border rounded p-4 space-y-2 ${
                  m.status === "unread" ? "border-pink-300 ring-1 ring-pink-100" : "border-zinc-200"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-zinc-900">{m.name}</span>
                    <span className="text-zinc-500 ml-2">&lt;{m.email}&gt;</span>
                    {m.status === "unread" && (
                      <span className="ml-2 px-2 py-0.5 rounded-full bg-pink-100 text-pink-700 text-[10px] font-medium">
                        New
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="text-zinc-400">{new Date(m.created_at).toLocaleDateString("en-IN")}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await updateMessageStatus(m.id, m.status === "unread" ? "read" : "unread", adminAuth.token);
                        load();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-zinc-200 rounded hover:border-zinc-900"
                    >
                      <Check size={11} /> {m.status === "unread" ? "Mark Read" : "Mark Unread"}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteMessageRemote(m.id, adminAuth.token);
                        load();
                      }}
                      className="p-1.5 text-zinc-400 hover:text-red-600"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                {m.subject && <div className="text-[11px] font-medium text-zinc-600">Subject: {m.subject}</div>}
                <p className="text-[12.5px] text-zinc-700 whitespace-pre-line">{m.message}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function KpiCard({ icon: Icon, label, value }) {
  return (
    <div className="bg-white border border-zinc-200 rounded p-4 flex items-center gap-3.5">
      <div className="w-10 h-10 rounded-full bg-pink-50 text-pink-700 flex items-center justify-center shrink-0">
        <Icon size={18} />
      </div>
      <div>
        <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">{label}</div>
        <div className="text-xl font-semibold text-zinc-900 mt-0.5">{value}</div>
      </div>
    </div>
  );
}
