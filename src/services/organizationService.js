
import api from "./api";

export const getMyOrganization = async () => {
    const response = await api.get("/organization/me");
    return response.data;
};
