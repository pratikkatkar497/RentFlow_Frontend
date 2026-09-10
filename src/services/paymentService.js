import api from "./api";

export const getPayments = async (
    page = 0,
    size = 10,
    status = ""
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

    const response = await api.get(`/payments?${params.toString()}`);

    return response.data;
};

export const getPaymentById = async (id) => {
    const response = await api.get(`/payments/${id}`);
    return response.data;
};

export const createPayment = async (paymentData) => {
    const response = await api.post("/payments", paymentData);
    return response.data;
};

export const updatePayment = async (id, paymentData) => {
    const response = await api.put(`/payments/${id}`, paymentData);
    return response.data;
};

export const markPaymentAsPaid = async (id) => {
    // IMPORTANT: backend endpoint is /pay
    const response = await api.patch(`/payments/${id}/pay`);
    return response.data;
};

export const getMyPayments = async () => {
    const response = await api.get("/payments/my");
    return response.data;
};

export const getMyPaymentById = async (id) => {
    const response = await api.get(`/payments/my/${id}`);
    return response.data;
};

