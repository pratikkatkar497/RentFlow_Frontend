
import api from "./api";

export const getPayments = async (page = 0, size = 10, status = "") => {
    const params = new URLSearchParams({
        page: String(page),
        size: String(size),
        sortBy: "id",
        direction: "desc",
    });

    if (status) params.append("status", status);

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

export const markPaymentAsPaid = async (id, paymentData) => {
    const response = await api.patch(`/payments/${id}/pay`, paymentData);
    return response.data;
};

export const getMyPayments = async (config = {}) => {
    const response = await api.get("/payments/my", config);
    return response.data;
};

export const getMyPaymentById = async (id) => {
    const response = await api.get(`/payments/my/${id}`);
    return response.data;
};

// Create a Razorpay order for rent or security deposit.
export const createRentRazorpayOrder = async (paymentId) => {
    const response = await api.post(
        `/payments/my/${paymentId}/razorpay/order`
    );
    return response.data;
};

// The backend verifies the Razorpay signature and transaction.
export const verifyRentRazorpayPayment = async (verificationData) => {
    const response = await api.post(
        "/payments/my/razorpay/verify",
        verificationData
    );
    return response.data;
};

// Generate a pending security-deposit payment record as an owner.
export const generateSecurityDepositPayment = async (paymentData) => {
    const response = await api.post(
        "/payments/security-deposit/generate",
        paymentData
    );
    return response.data;
};
