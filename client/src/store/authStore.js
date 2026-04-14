import { create } from "zustand";

const persisted = JSON.parse(localStorage.getItem("neoncode-auth") || "null");

export const useAuthStore = create((set) => ({
  user: persisted?.user || null,
  token: persisted?.token || null,
  setAuth: ({ user, token }) => {
    localStorage.setItem("neoncode-auth", JSON.stringify({ user, token }));
    set({ user, token });
  },
  updateUser: (user) => {
    const token = useAuthStore.getState().token;
    localStorage.setItem("neoncode-auth", JSON.stringify({ user, token }));
    set({ user });
  },
  logout: () => {
    localStorage.removeItem("neoncode-auth");
    set({ user: null, token: null });
  }
}));
