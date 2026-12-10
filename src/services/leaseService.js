import api from "./api";

export const getLeases = async (
    page = 0,
    size = 10,
    status = "",
    search = ""
) => {
    const params = new URLSearchParams({
        page,
        size,
        sortBy: "id",
        direction: "desc",
    });

    if (status) {
        params.append("status", status);
    }

    if (search.trim()) {
        params.append("search", search.trim());
    }

    const response = await api.get(`/leases?${params.toString()}`);
    return response.data;
};

export const getLeaseById = async (id) => {
    const response = await api.get(`/leases/${id}`);
    return response.data;
};

export const getMyLeases = async () => {
    const response = await api.get("/leases/my");
    return response.data;
};

export const createLease = async (leaseData) => {
    const response = await api.post("/leases", leaseData);
    return response.data;
};

export const updateLease = async (id, leaseData) => {
    const response = await api.put(`/leases/${id}`, leaseData);
    return response.data;
};

export const activateLease = async (id) => {
    const response = await api.post(`/leases/${id}/activate`);
    return response.data;
};

export const terminateLease = async (id) => {
    const response = await api.post(`/leases/${id}/terminate`);
    return response.data;
};

/**
 * Fetch the currently active lease
 * for the authenticated tenant.
 */
export const getMyActiveLease = async (config = {}) => {
    const response = await api.get("/leases/my/active", config);
    return response.data;
};