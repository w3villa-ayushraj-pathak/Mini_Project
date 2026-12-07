import api from "./api";

export const loginUser = async (data) => {
  const response = await api.post("/auth/login", data);

  return response.data;
};

export const registerUser = async (data) => {
  const response = await api.post("/auth/signup", data);

  return response.data;
};

export const verifyEmail = async (token) => {
  const response = await api.get(`/auth/verify-email/${token}`);

  return response.data;
};

export const getProfile = async () => {
  const response = await api.get("/profile/me");

  return response.data;
};

// Get current user with token (for OAuth flow initialization)
export const getMe = async () => {
  const response = await api.get("/auth/me");
  return response.data;
};

export const logoutUser = async () => {
  const response = await api.post("/auth/logout");
  return response.data;
};

// OAuth redirect URLs - backend handles the full OAuth flow and sets HttpOnly cookie
const getBackendUrl = () =>
  (import.meta.env.VITE_API_URL || "")
    .replace(/\/api\/?$/, "")
    .replace(/\/+$/, "");

export const getGoogleAuthUrl = () => {
  return `${getBackendUrl()}/api/auth/google`;
};

export const getFacebookAuthUrl = () => {
  return `${getBackendUrl()}/api/auth/facebook`;
};