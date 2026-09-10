import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
    },
});

api.interceptors.request.use(
    (config) => {

        const savedUser = localStorage.getItem("rentflow_user");

        if (savedUser) {

            const user = JSON.parse(savedUser);

            if (user.token) {
                config.headers.Authorization =
                    `Bearer ${user.token}`;
            }
        }

        return config;
    },

    (error) => {
        return Promise.reject(error);
    }
);

export default api;