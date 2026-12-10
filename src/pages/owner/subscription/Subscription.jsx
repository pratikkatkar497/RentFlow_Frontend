
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  Wallet,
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

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  fallback;

const formatPrice = (price) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(price ?? 0));

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getStatusClass = (status) =>
  `subscription-status subscription-status--${String(
    status ?? "unknown"
  ).toLowerCase()}`;

let razorpayScriptPromise = null;

const loadRazorpayScript = () => {
  if (window.Razorpay) return Promise.resolve(true);

  if (razorpayScriptPromise) return razorpayScriptPromise;

  razorpayScriptPromise = new Promise((resolve) => {
    const existingScript = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );

    const script = existingScript || document.createElement("script");

    const handleLoad = () => {
      cleanup();
      resolve(Boolean(window.Razorpay));
    };

    const handleError = () => {
      cleanup();
      razorpayScriptPromise = null;
      resolve(false);
    };

    const cleanup = () => {
      script.removeEventListener("load", handleLoad);
      script.removeEventListener("error", handleError);
    };

    script.addEventListener("load", handleLoad, { once: true });
    script.addEventListener("error", handleError, { once: true });

    if (!existingScript) {
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      document.body.appendChild(script);
    }
  });

  return razorpayScriptPromise;
};

const LoadingScreen = () => (
  <main className="subscription-page">
    <div className="subscription-loading">
      <LoaderCircle size={32} className="subscription-spinner" />
      <h2>Loading your subscription</h2>
      <p>Please wait while we retrieve your subscription details.</p>
    </div>
  </main>
);

const ErrorScreen = ({ message, onRetry, retrying }) => (
  <main className="subscription-page">
    <section className="subscription-empty-state">
      <div className="subscription-state-icon subscription-state-icon--error">
        <AlertCircle size={25} />
      </div>
      <h2>Unable to load subscription</h2>
      <p>{message}</p>
      <button
        type="button"
        className="subscription-button subscription-button--primary"
        onClick={onRetry}
        disabled={retrying}
      >
        {retrying ? (
          <LoaderCircle size={16} className="subscription-spinner" />
        ) : (
          <RefreshCw size={16} />
        )}
        Try again
      </button>
    </section>
  </main>
);

export default function Subscription() {
  const [subscription, setSubscription] = useState(null);
  const [plans, setPlans] = useState([]);

  const [loading, setLoading] = useState(true);
  const [plansLoading, setPlansLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [plansError, setPlansError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState(false);

  const [changingPlanId, setChangingPlanId] = useState(null);

  const mountedRef = useRef(false);
  const actionInProgressRef = useRef(false);
  const dashboardRequestRef = useRef(0);
  const plansRequestRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      dashboardRequestRef.current += 1;
      plansRequestRef.current += 1;
    };
  }, []);

  const loadDashboard = useCallback(async () => {
    const requestId = ++dashboardRequestRef.current;

    try {
      setError("");

      const response = await getMySubscriptionDashboard();
      const data = unwrapResponse(response);

      if (requestId === dashboardRequestRef.current) {
        setSubscription(data ?? null);
      }
    } catch (err) {
      if (requestId === dashboardRequestRef.current) {
        setError(
          getErrorMessage(
            err,
            "Unable to load your subscription. Please try again."
          )
        );
      }
    } finally {
      if (requestId === dashboardRequestRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  const loadPlans = useCallback(async () => {
    const requestId = ++plansRequestRef.current;

    try {
      setPlansError("");

      const response = await getActiveSubscriptionPlans();
      const data = unwrapResponse(response);

      const planList = Array.isArray(data)
        ? data
        : data?.plans ?? data?.content ?? [];

      if (requestId === plansRequestRef.current) {
        setPlans(Array.isArray(planList) ? planList : []);
      }
    } catch (err) {
      if (requestId === plansRequestRef.current) {
        setPlansError(
          getErrorMessage(err, "Unable to load available plans.")
        );
      }
    } finally {
      if (requestId === plansRequestRef.current) {
        setPlansLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    loadPlans();
  }, [loadDashboard, loadPlans]);

  const isFreePlan = useMemo(() => {
    if (!subscription) return false;

    return (
      String(subscription.planName ?? "").toUpperCase() === "FREE" ||
      Number(subscription.price ?? 0) === 0
    );
  }, [subscription]);

  const subscriptionStatus = String(
    subscription?.status ?? ""
  ).toUpperCase();

  const hasExpiredByDate = useMemo(() => {
    if (isFreePlan || !subscription?.endDate) return false;

    const endDate = new Date(subscription.endDate);
    return (
      !Number.isNaN(endDate.getTime()) &&
      endDate.getTime() < Date.now()
    );
  }, [isFreePlan, subscription?.endDate]);

  const isExpired =
    subscriptionStatus === "EXPIRED" || hasExpiredByDate;

  const handleRefresh = async () => {
    if (refreshing || loading) return;

    setRefreshing(true);
    setPlansLoading(true);
    setActionMessage("");
    setActionError(false);

    await Promise.all([loadDashboard(), loadPlans()]);
  };

  const handleChoosePlan = async (plan) => {
    if (!plan?.id) {
      setActionError(true);
      setActionMessage(
        "This plan is missing its ID. Please refresh the page."
      );
      return;
    }

    if (actionInProgressRef.current) return;

    actionInProgressRef.current = true;
    setChangingPlanId(plan.id);
    setActionMessage("");
    setActionError(false);

    try {
      const price = Number(plan.price ?? 0);

      if (price === 0) {
        await changeSubscriptionPlan(plan.id);

        if (!mountedRef.current) return;

        setActionMessage("Your FREE plan was updated successfully.");
        await loadDashboard();
        return;
      }

      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded) {
        throw new Error(
          "Razorpay Checkout could not be loaded. Check your internet connection and try again."
        );
      }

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

      if (!window.Razorpay) {
        throw new Error("Razorpay Checkout is not available.");
      }

      const releaseAction = () => {
        actionInProgressRef.current = false;

        if (mountedRef.current) {
          setChangingPlanId(null);
        }
      };

      const checkoutOptions = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency || "INR",
        name: "RentFlow",
        description: `Subscription: ${order.planName || plan.name}`,
        order_id: order.orderId,

        handler: async (paymentResponse) => {
          try {
            if (mountedRef.current) {
              setActionError(false);
              setActionMessage(
                "Payment received. Verifying with the server..."
              );
            }

            await verifyRazorpayPayment({
              razorpayOrderId: paymentResponse.razorpay_order_id,
              razorpayPaymentId: paymentResponse.razorpay_payment_id,
              razorpaySignature: paymentResponse.razorpay_signature,
            });

            if (mountedRef.current) {
              setActionError(false);
              setActionMessage(
                isExpired
                  ? "Payment verified successfully. Your subscription has been renewed."
                  : "Payment verified successfully. Your subscription is active."
              );
            }

            await loadDashboard();
          } catch (verificationError) {
            if (mountedRef.current) {
              setActionError(true);
              setActionMessage(
                getErrorMessage(
                  verificationError,
                  "Payment verification could not be completed. Do not pay again yet; check the payment status or contact support."
                )
              );
            }
          } finally {
            releaseAction();
          }
        },

        modal: {
          ondismiss: () => {
            releaseAction();

            if (mountedRef.current) {
              setActionMessage(
                "Checkout was closed. No subscription change was confirmed."
              );
              setActionError(false);
            }
          },
        },

        theme: {
          color: "#2563eb",
        },
      };

      const checkout = new window.Razorpay(checkoutOptions);

      checkout.on("payment.failed", (event) => {
        releaseAction();

        if (mountedRef.current) {
          setActionError(true);
          setActionMessage(
            event?.error?.description ||
              "Payment failed. Please check the payment status before trying again."
          );
        }
      });

      checkout.open();
    } catch (err) {
      if (mountedRef.current) {
        setActionError(true);
        setActionMessage(
          getErrorMessage(
            err,
            "Unable to process your plan selection. Please try again."
          )
        );
      }

      actionInProgressRef.current = false;

      if (mountedRef.current) {
        setChangingPlanId(null);
      }
    } finally {
      // A Razorpay checkout remains active until its callback or dismissal.
      // The callback releases the action lock.
      if (Number(plan.price ?? 0) === 0) {
        actionInProgressRef.current = false;

        if (mountedRef.current) {
          setChangingPlanId(null);
        }
      }
    }
  };

  if (loading) {
    return <LoadingScreen />;
  }

  if (error && !subscription) {
    return (
      <ErrorScreen
        message={error}
        onRetry={() => {
          setLoading(true);
          loadDashboard();
        }}
        retrying={loading}
      />
    );
  }

  return (
    <main className="subscription-page">
      <header className="subscription-header">
        <div className="subscription-header-copy">
          <span className="subscription-eyebrow">ACCOUNT MANAGEMENT</span>
          <h1>Subscription & Billing</h1>
          <p>Manage your RentFlow subscription and plan.</p>
        </div>

        <button
          type="button"
          className="subscription-button subscription-button--secondary subscription-refresh"
          onClick={handleRefresh}
          disabled={refreshing || loading}
        >
          <RefreshCw
            size={16}
            className={refreshing ? "subscription-spinner" : ""}
          />
          <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
        </button>
      </header>

      {error && (
        <div
          className="subscription-message subscription-message--error"
          role="alert"
        >
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {actionMessage && (
        <div
          className={`subscription-message ${
            actionError ? "subscription-message--error" : ""
          }`}
          role="status"
        >
          {actionError ? (
            <AlertCircle size={18} />
          ) : (
            <CheckCircle2 size={18} />
          )}
          <span>{actionMessage}</span>
        </div>
      )}

      {isExpired && (
        <div
          className="subscription-message subscription-message--error"
          role="alert"
        >
          <AlertCircle size={18} />
          <span>
            Your {subscription?.planName || ""} subscription has expired.
            Renew your current plan or purchase a different plan to
            activate your subscription again.
          </span>
        </div>
      )}

      <section className="subscription-current">
        <div className="subscription-current__heading">
          <div className="subscription-icon">
            <CreditCard size={22} />
          </div>

          <div className="subscription-current__title">
            <p className="subscription-eyebrow">CURRENT PLAN</p>
            <h2>{subscription?.planName || "No plan assigned"}</h2>
          </div>

          {subscription?.status && (
            <span className={getStatusClass(subscription.status)}>
              {subscription.status}
            </span>
          )}
        </div>

        <div className="subscription-current__price">
          <strong>{formatPrice(subscription?.price)}</strong>
          <span>
            {isFreePlan ? "No payment required" : "Subscription price"}
          </span>
        </div>

        <div className="subscription-details">
          <div className="subscription-detail">
            <CalendarDays size={18} />
            <div>
              <span>Start date</span>
              <strong>{formatDate(subscription?.startDate)}</strong>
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
                {subscription?.autoRenew ? "Enabled" : "Disabled"}
              </strong>
            </div>
          </div>
        </div>

        {(subscription?.subscriptionId != null ||
          subscription?.organizationName) && (
          <div className="subscription-reference">
            {subscription?.subscriptionId != null && (
              <span>
                Subscription reference: {subscription.subscriptionId}
              </span>
            )}

            {subscription?.organizationName && (
              <span>
                Organization: {subscription.organizationName}
              </span>
            )}
          </div>
        )}
      </section>

      <section className="subscription-plans-section">
        <div className="subscription-section-heading">
          <div>
            <span className="subscription-eyebrow">FIND YOUR FIT</span>
            <h2>
              {isExpired ? "Renew or Purchase a Plan" : "Available Plans"}
            </h2>
            <p>
              {isExpired
                ? "Renew your current subscription or choose another plan."
                : "Choose the plan that best fits your organization."}
            </p>
          </div>
        </div>

        {plansError && (
          <div
            className="subscription-message subscription-message--error"
            role="alert"
          >
            <AlertCircle size={18} />
            <span>{plansError}</span>
            <button
              type="button"
              className="subscription-inline-retry"
              onClick={() => {
                setPlansLoading(true);
                loadPlans();
              }}
            >
              Retry
            </button>
          </div>
        )}

        {plansLoading ? (
          <div className="subscription-plans-loading">
            <LoaderCircle size={23} className="subscription-spinner" />
            <span>Loading available plans...</span>
          </div>
        ) : !plansError && plans.length === 0 ? (
          <div className="subscription-empty-plans">
            <Wallet size={25} />
            <h3>No active plans available</h3>
            <p>Please check again later.</p>
          </div>
        ) : (
          <div className="subscription-plan-grid">
            {plans.map((plan) => {
              const isCurrentPlan =
                (subscription?.planId != null &&
                  Number(plan.id) === Number(subscription.planId)) ||
                (subscription?.planId == null &&
                  String(plan.name).toUpperCase() ===
                    String(subscription?.planName ?? "").toUpperCase());

              const isRenewal = isCurrentPlan && isExpired;
              const isBusy = changingPlanId === plan.id;

              const isDisabled =
                (isCurrentPlan && !isRenewal) ||
                changingPlanId !== null;

              return (
                <article
                  className={`subscription-plan-card ${
                    isCurrentPlan ? "subscription-plan-card--current" : ""
                  }`}
                  key={plan.id}
                >
                  <div className="subscription-plan-card__top">
                    <div className="subscription-icon">
                      <Wallet size={21} />
                    </div>

                    {isCurrentPlan && (
                      <span className="subscription-current-label">
                        {isRenewal ? "Expired Plan" : "Current Plan"}
                      </span>
                    )}
                  </div>

                  <h3>{plan.name}</h3>

                  <div className="subscription-plan-price">
                    <strong>{formatPrice(plan.price)}</strong>
                    <span>
                      {Number(plan.price ?? 0) === 0
                        ? "Free"
                        : String(plan.billingCycle ?? "billing cycle")
                            .replaceAll("_", " ")
                            .toLowerCase()}
                    </span>
                  </div>

                  <ul className="subscription-plan-features">
                    {plan.maxProperties != null && (
                      <li>
                        <CheckCircle2 size={16} />
                        <span>{plan.maxProperties} properties</span>
                      </li>
                    )}

                    {plan.maxUnits != null && (
                      <li>
                        <CheckCircle2 size={16} />
                        <span>{plan.maxUnits} units</span>
                      </li>
                    )}

                    {plan.maxTenants != null && (
                      <li>
                        <CheckCircle2 size={16} />
                        <span>{plan.maxTenants} tenants</span>
                      </li>
                    )}

                    {plan.maxUsers != null && (
                      <li>
                        <CheckCircle2 size={16} />
                        <span>{plan.maxUsers} users / staff</span>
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
                    {isBusy ? (
                      <>
                        <LoaderCircle
                          size={16}
                          className="subscription-spinner"
                        />
                        Processing...
                      </>
                    ) : isRenewal ? (
                      "Renew Current Plan"
                    ) : isCurrentPlan ? (
                      "Current Plan"
                    ) : Number(plan.price ?? 0) === 0 ? (
                      "Purchase FREE Plan"
                    ) : (
                      "Purchase New Plan"
                    )}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
