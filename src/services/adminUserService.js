import api from "./api";

export const getAdminUsers = async () => {
    const response = await api.get("/admin/users");
    return response.data;
};

export const getAdminUserById = async (id) => {
    const response = await api.get(`/admin/users/${id}`);
    return response.data;
};

export const updateAdminUserStatus = async (id, enabled) => {
    const response = await api.patch(
        `/admin/users/${id}/status?enabled=${enabled}`
    );

    return response.data;
};