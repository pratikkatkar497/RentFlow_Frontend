
import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  CreditCard,
  RefreshCw,
  ShieldCheck,
  Wallet,
  AlertCircle,
} from "lucide-react";

import {
  getMySubscriptionDashboard,
  getActiveSubscriptionPlans,
  changeSubscriptionPlan,
  createRazorpayOrder,
  verifyRazorpayPayment,
} from "../../../services/subscriptionService";

import "./Subscription.css";

const unwrapResponse = (response) =>
  response?.data?.data ?? response?.data ?? response;

const formatPrice = (price) => {
  const value = Number(price ?? 0);

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
};

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return date;

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getStatusClass = (status) =>
  `subscription-status subscription-status--${String(
    status ?? "unknown"
  ).toLowerCase()}`;

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existingScript = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );

    if (existingScript) {
      existingScript.addEventListener("load", () =>
        resolve(Boolean(window.Razorpay))
      );
      existingScript.addEventListener("error", () => resolve(false));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;

    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
  });

export default function Subscription() {
  const [subscription, setSubscription] = useState(null);
  const [plans, setPlans] = useState([]);

  const [loading, setLoading] = useState(true);
  const [plansLoading, setPlansLoading] = useState(true);
  const [error, setError] = useState("");
  const [plansError, setPlansError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [changingPlanId, setChangingPlanId] = useState(null);

  // ---------------------------------------------------------
  // LOAD SUBSCRIPTION DASHBOARD
  // ---------------------------------------------------------

  const loadDashboard = useCallback(async () => {
    try {
      setError("");

      const response = await getMySubscriptionDashboard();
      const data = unwrapResponse(response);

      setSubscription(data ?? null);
    } catch (err) {
      console.error("Failed to load subscription dashboard:", err);

      setError(
        err?.response?.data?.message ??
          "Unable to load your subscription. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // ---------------------------------------------------------
  // LOAD AVAILABLE PLANS
  // ---------------------------------------------------------

  const loadPlans = useCallback(async () => {
    try {
      setPlansError("");

      const response = await getActiveSubscriptionPlans();
      const data = unwrapResponse(response);

      const planList = Array.isArray(data)
        ? data
        : data?.plans ?? data?.content ?? [];

      setPlans(Array.isArray(planList) ? planList : []);
    } catch (err) {
      console.error("Failed to load subscription plans:", err);

      setPlansError(
        err?.response?.data?.message ??
          "Unable to load available plans."
      );
    } finally {
      setPlansLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    loadPlans();
  }, [loadDashboard, loadPlans]);

  // ---------------------------------------------------------
  // CURRENT SUBSCRIPTION STATUS
  // ---------------------------------------------------------

  const isFreePlan =
    String(subscription?.planName ?? "").toUpperCase() === "FREE" ||
    Number(subscription?.price ?? 0) === 0;

  const subscriptionStatus = String(
    subscription?.status ?? ""
  ).toUpperCase();

  const hasExpiredByDate =
    !isFreePlan &&
    subscription?.endDate &&
    new Date(subscription.endDate).getTime() < Date.now();

  const isExpired =
    subscriptionStatus === "EXPIRED" ||
    Boolean(hasExpiredByDate);

  // ---------------------------------------------------------
  // CHOOSE / RENEW SUBSCRIPTION PLAN
  // ---------------------------------------------------------

  const handleChoosePlan = async (plan) => {
    if (!plan?.id) {
      setActionMessage(
        "This plan is missing its ID. Please refresh the page."
      );
      return;
    }

    if (changingPlanId !== null) {
      return;
    }

    setActionMessage("");
    setChangingPlanId(plan.id);

    try {
      const price = Number(plan.price ?? 0);

      // FREE PLAN
      if (price === 0) {
        await changeSubscriptionPlan(plan.id);

        setActionMessage(
          "Your FREE plan was updated successfully."
        );

        await loadDashboard();

        setChangingPlanId(null);
        return;
      }

      // LOAD RAZORPAY CHECKOUT
      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded) {
        throw new Error(
          "Razorpay Checkout could not be loaded. Check your internet connection and try again."
        );
      }

      // CREATE PAYMENT ORDER
      const orderResponse = await createRazorpayOrder(plan.id);
      const order = unwrapResponse(orderResponse);

      if (
        !order?.orderId ||
        !order?.keyId ||
        order?.amount == null
      ) {
        throw new Error(
          "The server returned incomplete payment-order details."
        );
      }

      const checkoutOptions = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency || "INR",
        name: "RentFlow",
        description: `Subscription: ${order.planName || plan.name}`,
        order_id: order.orderId,

        handler: async (paymentResponse) => {
          try {
            setActionMessage(
              "Payment received. Verifying with the server..."
            );

            await verifyRazorpayPayment({
              razorpayOrderId:
                paymentResponse.razorpay_order_id,
              razorpayPaymentId:
                paymentResponse.razorpay_payment_id,
              razorpaySignature:
                paymentResponse.razorpay_signature,
            });

            setActionMessage(
              isExpired
                ? "Payment verified successfully. Your subscription has been renewed."
                : "Payment verified successfully. Your subscription is active."
            );

            await loadDashboard();
          } catch (verificationError) {
            console.error(
              "Razorpay payment verification failed:",
              verificationError
            );

            setActionMessage(
              verificationError?.response?.data?.message ??
                "Payment verification could not be completed. Do not pay again yet; contact support or check the payment status."
            );
          } finally {
            setChangingPlanId(null);
          }
        },

        modal: {
          ondismiss: () => {
            setChangingPlanId(null);

            setActionMessage(
              "Checkout was closed. No subscription change was confirmed."
            );
          },
        },

        theme: {
          color: "#2563eb",
        },
      };

      const checkout = new window.Razorpay(checkoutOptions);

      checkout.on("payment.failed", (event) => {
        console.error(
          "Razorpay payment failed:",
          event?.error
        );

        setActionMessage(
          event?.error?.description ??
            "Payment failed. Please check the payment status before trying again."
        );

        setChangingPlanId(null);
      });

      checkout.open();
    } catch (err) {
      console.error(
        "Unable to start subscription payment:",
        err
      );

      setActionMessage(
        err?.response?.data?.message ??
          err?.message ??
          "Unable to process your plan selection. Please try again."
      );

      setChangingPlanId(null);
    }
  };

  // ---------------------------------------------------------
  // LOADING SCREEN
  // ---------------------------------------------------------

  if (loading) {
    return (
      <div className="subscription-page">
        <p>Loading your subscription...</p>
      </div>
    );
  }

  // ---------------------------------------------------------
  // ERROR SCREEN
  // ---------------------------------------------------------

  if (error && !subscription) {
    return (
      <div className="subscription-page">
        <div className="subscription-message subscription-message--error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>

        <button
          type="button"
          className="subscription-button"
          onClick={() => {
            setLoading(true);
            loadDashboard();
          }}
        >
          Try again
        </button>
      </div>
    );
  }

  // ---------------------------------------------------------
  // SUBSCRIPTION PAGE
  // ---------------------------------------------------------

  return (
    <main className="subscription-page">
      <header className="subscription-header">
        <div>
          <h1>Subscription & Billing</h1>
          <p>Manage your RentFlow subscription and plan.</p>
        </div>

        <button
          type="button"
          className="subscription-button subscription-button--secondary"
          onClick={() => {
            setLoading(true);
            setPlansLoading(true);
            loadDashboard();
            loadPlans();
          }}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </header>

      {/* GENERAL ERROR */}

      {error && (
        <div className="subscription-message subscription-message--error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* PAYMENT / ACTION MESSAGE */}

      {actionMessage && (
        <div className="subscription-message">
          <span>{actionMessage}</span>
        </div>
      )}

      {/* EXPIRED SUBSCRIPTION MESSAGE */}

      {isExpired && (
        <div className="subscription-message subscription-message--error">
          <AlertCircle size={18} />

          <span>
            Your {subscription?.planName} subscription has expired.
            Renew your current plan or purchase a different plan
            to activate your subscription again.
          </span>
        </div>
      )}

      {/* CURRENT SUBSCRIPTION */}

      <section className="subscription-current">
        <div className="subscription-current__heading">
          <div className="subscription-icon">
            <CreditCard size={23} />
          </div>

          <div>
            <p className="subscription-eyebrow">
              CURRENT PLAN
            </p>

            <h2>
              {subscription?.planName || "No plan assigned"}
            </h2>
          </div>

          {subscription?.status && (
            <span className={getStatusClass(subscription.status)}>
              {subscription.status}
            </span>
          )}
        </div>

        <div className="subscription-current__price">
          <strong>
            {formatPrice(subscription?.price)}
          </strong>

          <span>
            {isFreePlan
              ? "No payment required"
              : "Subscription price"}
          </span>
        </div>

        <div className="subscription-details">
          <div className="subscription-detail">
            <CalendarDays size={18} />

            <div>
              <span>Start date</span>
              <strong>
                {formatDate(subscription?.startDate)}
              </strong>
            </div>
          </div>

          <div className="subscription-detail">
            <CalendarDays size={18} />

            <div>
              <span>End date</span>
              <strong>
                {isFreePlan
                  ? "No expiry"
                  : formatDate(subscription?.endDate)}
              </strong>
            </div>
          </div>

          <div className="subscription-detail">
            <RefreshCw size={18} />

            <div>
              <span>Renewal date</span>
              <strong>
                {isFreePlan
                  ? "Not applicable"
                  : formatDate(subscription?.renewalDate)}
              </strong>
            </div>
          </div>

          <div className="subscription-detail">
            <ShieldCheck size={18} />

            <div>
              <span>Auto-renewal</span>
              <strong>
                {subscription?.autoRenew
                  ? "Enabled"
                  : "Disabled"}
              </strong>
            </div>
          </div>
        </div>

        {subscription?.subscriptionId != null && (
          <p className="subscription-reference">
            Subscription reference: {subscription.subscriptionId}
          </p>
        )}

        {subscription?.organizationName && (
          <p className="subscription-reference">
            Organization: {subscription.organizationName}
          </p>
        )}
      </section>

      {/* AVAILABLE PLANS */}

      <section className="subscription-plans-section">
        <div className="subscription-section-heading">
          <div>
            <h2>
              {isExpired
                ? "Renew or Purchase a Plan"
                : "Available Plans"}
            </h2>

            <p>
              {isExpired
                ? "Renew your current subscription or choose another plan."
                : "Choose the plan that best fits your organization."}
            </p>
          </div>
        </div>

        {plansLoading && <p>Loading plans...</p>}

        {plansError && (
          <div className="subscription-message subscription-message--error">
            <AlertCircle size={18} />
            <span>{plansError}</span>
          </div>
        )}

        {!plansLoading &&
          !plansError &&
          plans.length === 0 && (
            <p>No active subscription plans are available.</p>
          )}

        <div className="subscription-plan-grid">
          {plans.map((plan) => {
            const isCurrentPlan =
              (
                subscription?.planId != null &&
                Number(plan.id) === Number(subscription.planId)
              ) ||
              (
                subscription?.planId == null &&
                String(plan.name).toUpperCase() ===
                  String(subscription?.planName ?? "").toUpperCase()
              );

            const isRenewal = isCurrentPlan && isExpired;

            const isBusy = changingPlanId === plan.id;

            const isDisabled =
              (isCurrentPlan && !isRenewal) ||
              changingPlanId !== null;

            return (
              <article
                className="subscription-plan-card"
                key={plan.id}
              >
                <div className="subscription-plan-card__top">
                  <div className="subscription-icon">
                    <Wallet size={22} />
                  </div>

                  {isCurrentPlan && (
                    <span className="subscription-current-label">
                      {isRenewal
                        ? "Expired Plan"
                        : "Current Plan"}
                    </span>
                  )}
                </div>

                <h3>{plan.name}</h3>

                <div className="subscription-plan-price">
                  <strong>
                    {formatPrice(plan.price)}
                  </strong>

                  <span>
                    {Number(plan.price ?? 0) === 0
                      ? "Free"
                      : String(
                          plan.billingCycle ?? "billing cycle"
                        )
                          .replaceAll("_", " ")
                          .toLowerCase()}
                  </span>
                </div>

                <ul className="subscription-plan-features">
                  {plan.maxProperties != null && (
                    <li>
                      <CheckCircle2 size={16} />
                      {plan.maxProperties} properties
                    </li>
                  )}

                  {plan.maxUnits != null && (
                    <li>
                      <CheckCircle2 size={16} />
                      {plan.maxUnits} units
                    </li>
                  )}

                  {plan.maxTenants != null && (
                    <li>
                      <CheckCircle2 size={16} />
                      {plan.maxTenants} tenants
                    </li>
                  )}

                  {plan.maxUsers != null && (
                    <li>
                      <CheckCircle2 size={16} />
                      {plan.maxUsers} users / staff
                    </li>
                  )}
                </ul>

                <button
                  type="button"
                  className={`subscription-button ${
                    isCurrentPlan && !isRenewal
                      ? "subscription-button--secondary"
                      : "subscription-button--primary"
                  }`}
                  disabled={isDisabled}
                  onClick={() => handleChoosePlan(plan)}
                >
                  {isBusy
                    ? "Processing..."
                    : isRenewal
                      ? "Renew Current Plan"
                      : isCurrentPlan
                        ? "Current Plan"
                        : Number(plan.price ?? 0) === 0
                          ? "Purchase FREE Plan"
                          : "Purchase New Plan"}
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
