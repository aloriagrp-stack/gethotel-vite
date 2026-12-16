import { useState } from "react";
import {
  ChevronLeft,
  Settings,
  User,
  Palette,
  Sliders,
  Database,
  BarChart3,
  Shield,
  LogIn,
  Archive,
  ArchiveRestore,
  Trash2,
  LogOut,
  Check,
} from "lucide-react";

export type SettingsSection =
  | "general"
  | "account"
  | "appearance"
  | "personalization"
  | "data"
  | "usage"
  | "security"
  | "login";

interface ConversationItem {
  id: string;
  title: string;
  displayTitle?: string;
  updatedAt?: string;
}

export type BubbleColor = "default" | "blue" | "emerald" | "purple" | "amber" | "rose";

interface SettingsPageProps {
  section: SettingsSection;
  onSelectSection: (section: SettingsSection) => void;
  onBackToChat: () => void;
  theme: "light" | "dark";
  onChangeTheme: (theme: "light" | "dark") => void;
  bubbleColor: BubbleColor;
  onChangeBubbleColor: (color: BubbleColor) => void;
  user: any;
  onOpenLogin: () => void;
  onGoogleLogin: () => void;
  onLogout: () => void;
  conversations: ConversationItem[];
  archivedIds: string[];
  onArchiveChat: (id: string) => void;
  onUnarchiveChat: (id: string) => void;
  onDeleteChat: (id: string) => void;
  onArchiveAll: () => void;
  onClearAllHistory: () => void;
}

const NAV_ITEMS: { id: SettingsSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "general", label: "General", icon: Settings },
  { id: "account", label: "Account", icon: User },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "personalization", label: "Personalization", icon: Sliders },
  { id: "data", label: "Data Controls", icon: Database },
  { id: "usage", label: "Usage", icon: BarChart3 },
  { id: "security", label: "Security", icon: Shield },
  { id: "login", label: "Login", icon: LogIn },
];

export default function SettingsPage({
  section,
  onSelectSection,
  onBackToChat,
  theme,
  onChangeTheme,
  bubbleColor,
  onChangeBubbleColor,
  user,
  onOpenLogin,
  onGoogleLogin,
  onLogout,
  conversations,
  archivedIds,
  onArchiveChat,
  onUnarchiveChat,
  onDeleteChat,
  onArchiveAll,
  onClearAllHistory,
}: SettingsPageProps) {
  const isDark = theme === "dark";

  const [language, setLanguage] = useState<string>(() => localStorage.getItem("chatghs_lang") || "Hinglish");
  const [currency, setCurrency] = useState<string>(() => localStorage.getItem("chatghs_currency") || "INR");
  const [travelStyle, setTravelStyle] = useState<string>(() => localStorage.getItem("chatghs_pref_style") || "Balanced");
  const [customNote, setCustomNote] = useState<string>(() => localStorage.getItem("chatghs_pref_note") || "");
  const [savedFlag, setSavedFlag] = useState(false);
  const [dataTab, setDataTab] = useState<"active" | "archived">("active");

  const mutedCls = isDark ? "text-slate-400" : "text-slate-500";
  const borderCls = isDark ? "border-white/10" : "border-slate-200";
  const inputCls = isDark
    ? "bg-transparent border-white/15 text-slate-100 placeholder-slate-500 focus:border-white/40"
    : "bg-transparent border-slate-300 text-slate-900 placeholder-slate-400 focus:border-slate-500";

  const savePreferences = (nextLang?: string, nextCurr?: string, nextStyle?: string, nextNote?: string) => {
    if (nextLang !== undefined) localStorage.setItem("chatghs_lang", nextLang);
    if (nextCurr !== undefined) localStorage.setItem("chatghs_currency", nextCurr);
    if (nextStyle !== undefined) localStorage.setItem("chatghs_pref_style", nextStyle);
    if (nextNote !== undefined) localStorage.setItem("chatghs_pref_note", nextNote);
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 1800);
  };

  const activeChats = conversations.filter((c) => !archivedIds.includes(c.id));
  const archivedChats = conversations.filter((c) => archivedIds.includes(c.id));

  return (
    <div className={`flex-1 h-full overflow-hidden flex flex-col md:flex-row relative z-10 ${isDark ? "text-slate-100" : "text-slate-900"}`}>
      {/* Persistent Settings Sidebar */}
      <aside className={`w-full md:w-60 shrink-0 border-b md:border-b-0 md:border-r ${borderCls} ${isDark ? "bg-[#0b0b0e]/90" : "bg-slate-50/80"} backdrop-blur-xl p-4 flex flex-col gap-4`}>
        <div className="flex items-center justify-between">
          <button
            onClick={onBackToChat}
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors cursor-pointer ${
              isDark
                ? "border-white/15 bg-white/5 hover:bg-white/10 text-slate-200"
                : "border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
            }`}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Back to Chat</span>
          </button>
        </div>

        <div className="px-2 hidden md:block">
          <h1 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Settings</h1>
        </div>

        <nav className="flex md:flex-col gap-1 overflow-x-auto no-scrollbar pb-1 md:pb-0">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectSection(item.id)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? isDark
                      ? "bg-white/12 text-white font-semibold"
                      : "bg-slate-900 text-white font-semibold"
                    : isDark
                    ? "text-slate-400 hover:text-slate-200 hover:bg-white/5"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-5 sm:p-8">
        <div className="max-w-2xl mx-auto space-y-5">
          {savedFlag && (
            <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${
              isDark ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400" : "bg-emerald-50 border-emerald-200 text-emerald-700"
            }`}>
              <Check className="w-3.5 h-3.5" /> Saved
            </div>
          )}

          {section === "general" && (
            <div className="space-y-6">
              <div className={`pb-4 border-b ${borderCls}`}>
                <h2 className="text-base font-semibold">General</h2>
                <p className={`text-xs mt-0.5 ${mutedCls}`}>Language and default currency preferences</p>
              </div>

              <div className={`pb-5 border-b ${borderCls} flex items-center justify-between gap-4`}>
                <div>
                  <p className="text-xs font-medium">Response Language</p>
                  <p className={`text-[11px] mt-0.5 ${mutedCls}`}>Preferred chat reply language</p>
                </div>
                <select
                  value={language}
                  onChange={(e) => {
                    setLanguage(e.target.value);
                    savePreferences(e.target.value);
                  }}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-medium outline-none cursor-pointer ${inputCls}`}
                >
                  <option value="Hinglish" className={isDark ? "bg-[#09090b]" : "bg-white"}>Hinglish</option>
                  <option value="English" className={isDark ? "bg-[#09090b]" : "bg-white"}>English</option>
                  <option value="Hindi" className={isDark ? "bg-[#09090b]" : "bg-white"}>Hindi</option>
                </select>
              </div>

              <div className={`pb-5 border-b ${borderCls} flex items-center justify-between gap-4`}>
                <div>
                  <p className="text-xs font-medium">Currency</p>
                  <p className={`text-[11px] mt-0.5 ${mutedCls}`}>Display hotel &amp; package prices in</p>
                </div>
                <select
                  value={currency}
                  onChange={(e) => {
                    setCurrency(e.target.value);
                    savePreferences(undefined, e.target.value);
                  }}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-medium outline-none cursor-pointer ${inputCls}`}
                >
                  <option value="INR" className={isDark ? "bg-[#09090b]" : "bg-white"}>INR (₹)</option>
                  <option value="USD" className={isDark ? "bg-[#09090b]" : "bg-white"}>USD ($)</option>
                </select>
              </div>
            </div>
          )}

          {section === "account" && (
            <div className="space-y-6">
              <div className={`pb-4 border-b ${borderCls}`}>
                <h2 className="text-base font-semibold">Account</h2>
                <p className={`text-xs mt-0.5 ${mutedCls}`}>Manage your GetHotelStays profile</p>
              </div>
              <div className={`pb-5 border-b ${borderCls}`}>
                {user ? (
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{user.name || user.firstName || "Account"}</p>
                      <p className={`text-xs truncate mt-0.5 ${mutedCls}`}>{user.email}</p>
                    </div>
                    <button
                      onClick={onLogout}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                        isDark ? "bg-red-500/15 text-red-400 hover:bg-red-500/25" : "bg-red-50 text-red-600 hover:bg-red-100"
                      }`}
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Log out</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold">Guest Session</p>
                      <p className={`text-xs mt-0.5 ${mutedCls}`}>Sign in to sync your chats and bookings.</p>
                    </div>
                    <button
                      onClick={onOpenLogin}
                      className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                        isDark ? "bg-white text-black hover:bg-slate-200" : "bg-slate-900 text-white hover:bg-slate-800"
                      }`}
                    >
                      Sign In
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {section === "appearance" && (
            <div className="space-y-6">
              <div className={`pb-4 border-b ${borderCls}`}>
                <h2 className="text-base font-semibold">Appearance</h2>
                <p className={`text-xs mt-0.5 ${mutedCls}`}>Choose Light or Dark theme and your message color</p>
              </div>
              <div className={`pb-5 border-b ${borderCls} flex items-center justify-between gap-4`}>
                <div>
                  <p className="text-xs font-medium">Theme</p>
                  <p className={`text-[11px] mt-0.5 ${mutedCls}`}>Switch between light and dark surface</p>
                </div>
                <div className={`inline-flex p-1 rounded-xl border ${isDark ? "border-white/10" : "border-slate-200"}`}>
                  <button
                    onClick={() => onChangeTheme("light")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      theme === "light" ? "bg-slate-900 text-white" : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    Light
                  </button>
                  <button
                    onClick={() => onChangeTheme("dark")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      theme === "dark" ? "bg-white/15 text-white" : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    Dark
                  </button>
                </div>
              </div>

              <div className={`pb-5 border-b ${borderCls} space-y-4`}>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium">Message Color</p>
                    <p className={`text-[11px] mt-0.5 ${mutedCls}`}>Color of the messages you send</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {(
                      [
                        { id: "default", label: "Default", dot: isDark ? "bg-[#2a2a30]" : "bg-slate-200" },
                        { id: "blue", label: "Blue", dot: "bg-blue-600" },
                        { id: "emerald", label: "Emerald", dot: "bg-emerald-600" },
                        { id: "purple", label: "Purple", dot: "bg-violet-600" },
                        { id: "amber", label: "Amber", dot: "bg-amber-600" },
                        { id: "rose", label: "Rose", dot: "bg-rose-600" },
                      ] as { id: BubbleColor; label: string; dot: string }[]
                    ).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onChangeBubbleColor(c.id)}
                        title={c.label}
                        className={`w-6 h-6 rounded-full ${c.dot} transition-transform cursor-pointer flex items-center justify-center ${
                          bubbleColor === c.id
                            ? isDark
                              ? "ring-2 ring-white ring-offset-2 ring-offset-[#09090b] scale-110"
                              : "ring-2 ring-slate-900 ring-offset-2 ring-offset-white scale-110"
                            : "opacity-75 hover:opacity-100"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Live Preview */}
                <div className="flex justify-end pt-1">
                  <div
                    className={`px-4 py-2 text-xs font-medium rounded-2xl rounded-tr-sm border ${
                      bubbleColor === "blue"
                        ? "bg-blue-600 border-blue-500 text-white"
                        : bubbleColor === "emerald"
                        ? "bg-emerald-600 border-emerald-500 text-white"
                        : bubbleColor === "purple"
                        ? "bg-violet-600 border-violet-500 text-white"
                        : bubbleColor === "amber"
                        ? "bg-amber-600 border-amber-500 text-white"
                        : bubbleColor === "rose"
                        ? "bg-rose-600 border-rose-500 text-white"
                        : isDark
                        ? "bg-[#1f1f23] border-[#2d2d34] text-slate-100"
                        : "bg-slate-100 border-slate-200/80 text-slate-800"
                    }`}
                  >
                    Hi, show me hotels in Delhi
                  </div>
                </div>
              </div>
            </div>
          )}

          {section === "personalization" && (
            <div className="space-y-6">
              <div className={`pb-4 border-b ${borderCls}`}>
                <h2 className="text-base font-semibold">Personalization</h2>
                <p className={`text-xs mt-0.5 ${mutedCls}`}>Help the assistant tailor hotel &amp; itinerary suggestions</p>
              </div>

              <div className={`pb-5 border-b ${borderCls} space-y-2.5`}>
                <label className="text-xs font-medium block">Preferred Stay Style</label>
                <div className="flex flex-wrap gap-2">
                  {["Budget", "Balanced", "Couple Friendly", "Luxury", "Business"].map((style) => (
                    <button
                      key={style}
                      onClick={() => {
                        setTravelStyle(style);
                        savePreferences(undefined, undefined, style);
                      }}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                        travelStyle === style
                          ? isDark
                            ? "bg-white text-black border-white"
                            : "bg-slate-900 text-white border-slate-900"
                          : isDark
                          ? "border-white/15 text-slate-300 hover:bg-white/5"
                          : "border-slate-300 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium block">Custom Travel Instructions</label>
                <textarea
                  rows={3}
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  onBlur={() => savePreferences(undefined, undefined, undefined, customNote)}
                  placeholder="e.g. Prefer hotels near metro stations, early check-in, free Wi-Fi..."
                  className={`w-full rounded-xl border p-3 text-xs outline-none resize-y ${inputCls}`}
                />
              </div>
            </div>
          )}

          {section === "data" && (
            <div className="space-y-5">
              <div className={`pb-4 border-b ${borderCls} flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
                <div>
                  <h2 className="text-base font-semibold">Data Controls</h2>
                  <p className={`text-xs mt-0.5 ${mutedCls}`}>Archive or permanently delete your conversations</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={onArchiveAll}
                    disabled={activeChats.length === 0}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      isDark ? "border-white/15 hover:bg-white/10 text-slate-200" : "border-slate-300 hover:bg-slate-100 text-slate-700"
                    }`}
                  >
                    <Archive className="w-3.5 h-3.5" />
                    <span>Archive All</span>
                  </button>
                  <button
                    onClick={onClearAllHistory}
                    disabled={conversations.length === 0}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      isDark ? "bg-red-500/15 text-red-400 hover:bg-red-500/25" : "bg-red-50 text-red-600 hover:bg-red-100"
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete All</span>
                  </button>
                </div>
              </div>

              <div className={`flex gap-2 border-b pb-3 ${borderCls}`}>
                <button
                  onClick={() => setDataTab("active")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    dataTab === "active"
                      ? isDark ? "bg-white/15 text-white" : "bg-slate-900 text-white"
                      : mutedCls
                  }`}
                >
                  Active Chats ({activeChats.length})
                </button>
                <button
                  onClick={() => setDataTab("archived")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    dataTab === "archived"
                      ? isDark ? "bg-white/15 text-white" : "bg-slate-900 text-white"
                      : mutedCls
                  }`}
                >
                  Archived ({archivedChats.length})
                </button>
              </div>

              <div className={`divide-y ${isDark ? "divide-white/10" : "divide-slate-200"} max-h-[380px] overflow-y-auto pr-1`}>
                {(dataTab === "active" ? activeChats : archivedChats).length === 0 ? (
                  <p className={`text-xs py-8 text-center ${mutedCls}`}>
                    {dataTab === "active" ? "No active chats." : "No archived chats."}
                  </p>
                ) : (
                  (dataTab === "active" ? activeChats : archivedChats).map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <span className="text-xs font-medium truncate flex-1">{c.displayTitle || c.title}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {dataTab === "active" ? (
                          <button
                            onClick={() => onArchiveChat(c.id)}
                            title="Archive chat"
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              isDark ? "hover:bg-white/10 text-slate-400 hover:text-slate-200" : "hover:bg-slate-200 text-slate-500 hover:text-slate-800"
                            }`}
                          >
                            <Archive className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button
                            onClick={() => onUnarchiveChat(c.id)}
                            title="Unarchive chat"
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              isDark ? "hover:bg-white/10 text-slate-400 hover:text-emerald-400" : "hover:bg-slate-200 text-slate-500 hover:text-emerald-600"
                            }`}
                          >
                            <ArchiveRestore className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => onDeleteChat(c.id)}
                          title="Delete chat"
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            isDark ? "hover:bg-red-500/15 text-slate-400 hover:text-red-400" : "hover:bg-red-50 text-slate-500 hover:text-red-600"
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {section === "usage" && (
            <div className="space-y-6">
              <div className={`pb-4 border-b ${borderCls}`}>
                <h2 className="text-base font-semibold">Usage</h2>
                <p className={`text-xs mt-0.5 ${mutedCls}`}>Overview of your local &amp; account chat activity</p>
              </div>
              <div className={`grid grid-cols-3 gap-6 pb-5 border-b ${borderCls}`}>
                <div>
                  <p className={`text-[11px] ${mutedCls}`}>Total Chats</p>
                  <p className="text-2xl font-bold mt-1">{conversations.length}</p>
                </div>
                <div>
                  <p className={`text-[11px] ${mutedCls}`}>Active</p>
                  <p className="text-2xl font-bold mt-1">{activeChats.length}</p>
                </div>
                <div>
                  <p className={`text-[11px] ${mutedCls}`}>Archived</p>
                  <p className="text-2xl font-bold mt-1">{archivedChats.length}</p>
                </div>
              </div>
            </div>
          )}

          {section === "security" && (
            <div className="space-y-6">
              <div className={`pb-4 border-b ${borderCls}`}>
                <h2 className="text-base font-semibold">Security</h2>
                <p className={`text-xs mt-0.5 ${mutedCls}`}>Session &amp; device access controls</p>
              </div>
              <div className={`pb-5 border-b ${borderCls} flex items-center justify-between gap-4`}>
                <div>
                  <p className="text-xs font-medium">Current Device Session</p>
                  <p className={`text-[11px] mt-0.5 ${mutedCls}`}>
                    {user ? `Authenticated as ${user.email}` : "Guest browser session (local storage)"}
                  </p>
                </div>
                {user && (
                  <button
                    onClick={onLogout}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      isDark ? "bg-white/10 hover:bg-red-500/20 hover:text-red-400 text-slate-200" : "bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-700"
                    }`}
                  >
                    Sign Out Device
                  </button>
                )}
              </div>
            </div>
          )}

          {section === "login" && (
            <div className="space-y-6">
              <div className={`pb-4 border-b ${borderCls}`}>
                <h2 className="text-base font-semibold">Login</h2>
                <p className={`text-xs mt-0.5 ${mutedCls}`}>Connected authentication provider</p>
              </div>
              <div className={`pb-5 border-b ${borderCls} flex items-center justify-between gap-4`}>
                <div>
                  <p className="text-xs font-medium">Google Sign-In</p>
                  <p className={`text-[11px] mt-0.5 ${mutedCls}`}>
                    {user ? `Connected (${user.email})` : "Not connected"}
                  </p>
                </div>
                {user ? (
                  <button
                    onClick={onLogout}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                      isDark ? "bg-red-500/15 text-red-400 hover:bg-red-500/25" : "bg-red-50 text-red-600 hover:bg-red-100"
                    }`}
                  >
                    Disconnect
                  </button>
                ) : (
                  <button
                    onClick={onGoogleLogin}
                    className={`px-4 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                      isDark ? "bg-white text-black hover:bg-slate-200" : "bg-slate-900 text-white hover:bg-slate-800"
                    }`}
                  >
                    Sign In with Google
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
