"use client";

import { apiFetch } from "@/lib/api-client";
import { useState } from "react";

export function ConnectButton({
  toUserId,
  initialStatus,
}: {
  toUserId: string;
  initialStatus: string | null;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [busy, setBusy] = useState(false);

  async function connect() {
    setBusy(true);
    const res = await apiFetch("/api/connections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toUserId }),
    });
    const data = await res.json();
    if (res.ok) setStatus(data.status ?? "pending");
    setBusy(false);
  }

  return (
    <button
      type="button"
      onClick={connect}
      disabled={busy || status === "pending" || status === "accepted"}
      className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-70"
    >
      {status === "accepted" ? "Connected" : status === "pending" ? "Request sent" : "Connect"}
    </button>
  );
}
