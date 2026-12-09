
import api from "./api";

export const getMySubscriptionDashboard = async () => {
  const response = await api.get("/organization/subscription/dashboard");
  return response.data;
};

export const getActiveSubscriptionPlans = async () => {
  const response = await api.get("/subscription-plans/active");
  return response.data;
};

export const changeSubscriptionPlan = async (planId) => {
  const response = await api.post("/organization/subscription/change-plan", {
    planId,
  });
  return response.data;
};

export const createRazorpayOrder = async (planId) => {
  const response = await api.post("/organization/subscription/razorpay/order", {
    planId,
  });
  return response.data;
};

export const verifyRazorpayPayment = async (paymentData) => {
  const response = await api.post(
    "/organization/subscription/razorpay/verify",
    paymentData
  );
  return response.data;
};
