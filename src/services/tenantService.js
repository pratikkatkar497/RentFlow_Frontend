import api from "./api";

export const getTenants = async () => {
    const response = await api.get("/tenants?page=0&size=100");
    return response.data;
};

export const getTenantById = async (id) => {
    const response = await api.get(`/tenants/${id}`);
    return response.data;
};

export const createTenant = async (tenantData) => {
    const response = await api.post("/tenants", tenantData);
    return response.data;
};

export const updateTenant = async (tenantId, tenantData) => {
    const response = await api.put(
        `/tenants/${tenantId}`,
        tenantData
    );

    return response?.data?.data ?? response?.data ?? response;
};

export const deactivateTenant = async (id) => {
    const response = await api.patch(`/tenants/${id}/deactivate`);
    return response.data;
};