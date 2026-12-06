import { apiRequest, TOKEN_KEY, USER_KEY } from "./api.js";

async function authenticate(path, body) {
  const result = await apiRequest(path, { method: "POST", body });
  localStorage.setItem(TOKEN_KEY, result.token);
  localStorage.setItem(USER_KEY, JSON.stringify(result.user));
  return result;
}

export const loginUser = (email, password) =>
  authenticate("/auth/login", { email, password });

export const registerUser = (name, email, password) =>
  authenticate("/auth/register", { name, email, password });

export const isLoggedIn = () => Boolean(localStorage.getItem(TOKEN_KEY));

export function logoutUser() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
