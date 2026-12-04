import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { User, LogOut, ChevronDown } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

export default function Navbar() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fullName =
    user?.user_metadata?.full_name || user?.email?.split("@")[0] || "User";

  const avatarUrl = user?.user_metadata?.avatar_url;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Logout failed:", error.message);
      return;
    }

    setOpen(false);
    navigate("/login", { replace: true });
  }

  function handleProfile() {
    setOpen(false);
    navigate("/profile");
  }

  return (
    <header className="flex h-16 items-center justify-between border-b bg-white px-6">
      {/* Left section */}
      <SidebarTrigger />
      <div>
        <h1 className="text-lg font-semibold text-slate-800">SupportDesk</h1>
      </div>

      {/* Right section */}
      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="flex items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-slate-100"
        >
          {/* Profile picture */}
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={fullName}
              className="h-9 w-9 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700">
              {fullName.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="hidden text-left sm:block">
            <p className="text-sm font-medium text-slate-800">{fullName}</p>
            <p className="text-xs text-slate-500">{user?.email}</p>
          </div>

          <ChevronDown
            size={16}
            className={`text-slate-500 transition-transform ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>

        {/* Dropdown */}
        {open && (
          <div className="absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-lg border bg-white py-1 shadow-lg">
            <button
              type="button"
              onClick={handleProfile}
              className="flex w-full items-center gap-3 px-4 py-3 text-sm text-slate-700 hover:bg-slate-100"
            >
              <User size={17} />
              Edit Profile
            </button>

            <div className="border-t" />

            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 px-4 py-3 text-sm text-red-600 hover:bg-red-50"
            >
              <LogOut size={17} />
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
