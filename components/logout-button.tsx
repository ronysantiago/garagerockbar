"use client";
import { LogOut } from "lucide-react";

export function LogoutButton() {
  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.assign("/admin/login");
  }
  return <button className="admin-logout" onClick={logout}><LogOut size={15} /> Salir</button>;
}
