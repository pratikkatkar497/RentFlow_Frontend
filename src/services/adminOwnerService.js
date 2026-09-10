import api from "./api";

// Create Owner
export const createOwner = async (ownerData) => {
    const response = await api.post(
        "/admin/owners",
        ownerData
    );

    return response.data;
};

// Get All Owners
export const getOwners = async () => {
    const response = await api.get(
        "/admin/owners"
    );

    return response.data;
};

// Get Owner By ID
export const getOwnerById = async (id) => {
    const response = await api.get(
        `/admin/owners/${id}`
    );

    return response.data;
};

// Enable / Disable Owner
export const updateOwnerStatus = async (
    id,
    enabled
) => {
    const response = await api.patch(
        `/admin/owners/${id}/status?enabled=${enabled}`
    );

    return response.data;
};

export const updateOwner = async (id, ownerData) => {
    const response = await api.put(
        `/admin/owners/${id}`,
        ownerData
    );

    return response.data;
};