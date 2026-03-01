import { create } from "zustand";
import { persist } from "zustand/middleware";

interface UIState {
  darkMode: boolean;
  sidebarOpen: boolean;
  setDarkMode: (v: boolean) => void;
  toggleDarkMode: () => void;
  setSidebarOpen: (v: boolean) => void;
  toggleSidebar: () => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      darkMode: false,
      sidebarOpen: true,
      setDarkMode: (v) => {
        set({ darkMode: v });
        if (typeof document !== "undefined") {
          document.documentElement.classList.toggle("dark", v);
        }
      },
      toggleDarkMode: () =>
        set((s) => {
          const v = !s.darkMode;
          if (typeof document !== "undefined") {
            document.documentElement.classList.toggle("dark", v);
          }
          return { darkMode: v };
        }),
      setSidebarOpen: (v) => set({ sidebarOpen: v }),
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
    }),
    { name: "tallerapp-ui", partialize: (s) => ({ darkMode: s.darkMode }) }
  )
);
