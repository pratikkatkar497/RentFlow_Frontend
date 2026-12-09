import axios from "axios";
const STORAGE_KEY = "rentflow_user";
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});
/** * Attach JWT to authenticated requests. */ api.interceptors.request.use(
  (config) => {
    try {
      const savedUser = localStorage.getItem(STORAGE_KEY);
      if (savedUser) {
        const user = JSON.parse(savedUser);
        if (user?.token) {
          config.headers.Authorization = `Bearer ${user.token}`;
        }
      }
    } catch (error) {
      /* * Ignore invalid localStorage data. * Public requests such as login/register * must continue to work. */
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);
export default api;
