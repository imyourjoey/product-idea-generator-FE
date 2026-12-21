import axios from "axios";

// The API is served by the same Cloudflare Worker as this site, so requests go to the
// same origin ("/api/...") in both local dev and production.
const axiosInstance = axios.create({
  baseURL: "/",
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// If the saved sign-in has expired or was revoked, clear it and go to the login page.
// Login and logout are skipped: a wrong password also returns 401.
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url ?? "";
    const isAuthCall = url.includes("/api/login") || url.includes("/api/logout");
    if (error.response?.status === 401 && !isAuthCall && localStorage.getItem("token")) {
      localStorage.removeItem("token");
      localStorage.removeItem("name");
      localStorage.removeItem("email");
      window.location.assign("/login?expired=1");
      // Leave the request pending so the page doesn't also show an error alert while the
      // browser moves to the login page.
      return new Promise(() => {});
    }
    return Promise.reject(error);
  }
);

/** A readable message for an alert: the API's own message if it sent one. */
export function errorMessage(error) {
  return error?.response?.data?.message ?? "Something went wrong. Please try again.";
}

export default axiosInstance;
