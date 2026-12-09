import api from "./api";

export const getOrganizations = async () => {
    const response = await api.get("/admin/organizations");
    return response.data;
};

export const getOrganizationById = async (id) => {
    const response = await api.get(`/admin/organizations/${id}`);
    return response.data;
};

export const getOrganizationOverview = async (id) => {
    const response = await api.get(
        `/admin/organizations/${id}/overview`
    );
    return response.data;
};

export const getSubscriptionPurchaseHistory = async (
    organizationId,
    page = 0,
    size = 10
) => {
    const response = await api.get("/admin/subscription-purchases", {
        params: {
            organizationId,
            page,
            size,
        },
    });

    return response.data;
};

export const createOrganization = async (organizationData) => {
    const response = await api.post(
        "/admin/organizations",
        organizationData
    );
    return response.data;
};

export const updateOrganization = async (id, organizationData) => {
    const response = await api.put(
        `/admin/organizations/${id}`,
        organizationData
    );
    return response.data;
};

export const deactivateOrganization = async (id) => {
    const response = await api.patch(
        `/admin/organizations/${id}/deactivate`
    );
    return response.data;
};

export const activateOrganization = async (id) => {
    const response = await api.patch(
        `/admin/organizations/${id}/activate`
    );
    return response.data;
};