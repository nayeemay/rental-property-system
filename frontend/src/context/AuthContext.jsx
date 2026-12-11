import { createContext, useContext, useState, useEffect } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved =
        localStorage.getItem("rentease_user") || localStorage.getItem("user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => {
    return (
      localStorage.getItem("rentease_token") ||
      localStorage.getItem("token") ||
      null
    );
  });

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem("rentease_user", JSON.stringify(user));
        localStorage.setItem("user", JSON.stringify(user));
      } else {
        localStorage.removeItem("rentease_user");
        localStorage.removeItem("user");
      }
    } catch {
      // ignore storage errors
    }
  }, [user]);

  useEffect(() => {
    try {
      if (token) {
        localStorage.setItem("rentease_token", token);
        localStorage.setItem("token", token);
      } else {
        localStorage.removeItem("rentease_token");
        localStorage.removeItem("token");
      }
    } catch {
      // ignore storage errors
    }
  }, [token]);

  const login = (userData, authToken) => {
    setUser(userData);
    setToken(authToken);
    try {
      localStorage.setItem("rentease_user", JSON.stringify(userData));
      localStorage.setItem("user", JSON.stringify(userData));
      localStorage.setItem("rentease_token", authToken);
      localStorage.setItem("token", authToken);
    } catch {
      // ignore
    }
  };

  const logout = () => {
    try {
      localStorage.removeItem("rentease_token");
      localStorage.removeItem("rentease_user");
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    } catch {
      // ignore
    }
    setUser(null);
    setToken(null);
    window.location.href = "/";
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}