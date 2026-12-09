
import api from "./api";

export const getAdmins = async () => {
    const response = await api.get("/admin/admins");
    return response.data;
};

export const createAdmin = async (adminData) => {
    const response = await api.post("/admin/admins", adminData);
    return response.data;
};

export const updateAdminStatus = async (id, enabled) => {
    const response = await api.patch(
        `/admin/admins/${id}/status`,
        null,
        { params: { enabled } }
    );

    return response.data;
};
