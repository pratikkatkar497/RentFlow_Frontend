
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Settings,
  UserRound,
  Bell,
  ShieldCheck,
  Palette,
  Save,
  LockKeyhole,
  CheckCircle2,
  ArrowLeft,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import {
  getMyProfile,
  updateMyProfile,
  changePassword,
} from "../../../services/profileService";
import "./AdminSettings.css";

const PREFERENCES_KEY = "rentflow_admin_preferences";

const DEFAULT_PREFERENCES = {
  emailNotifications: true,
  platformAlerts: true,
  organizationUpdates: true,
  subscriptionAlerts: true,
  theme: "light",
};

const INITIAL_PROFILE = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
};

const INITIAL_PASSWORD = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

const getStoredPreferences = () => {
  try {
    const stored = localStorage.getItem(PREFERENCES_KEY);

    if (!stored) return { ...DEFAULT_PREFERENCES };

    const parsed = JSON.parse(stored);

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ...DEFAULT_PREFERENCES };
    }

    return {
      ...DEFAULT_PREFERENCES,
      emailNotifications:
        typeof parsed.emailNotifications === "boolean"
          ? parsed.emailNotifications
          : DEFAULT_PREFERENCES.emailNotifications,
      platformAlerts:
        typeof parsed.platformAlerts === "boolean"
          ? parsed.platformAlerts
          : DEFAULT_PREFERENCES.platformAlerts,
      organizationUpdates:
        typeof parsed.organizationUpdates === "boolean"
          ? parsed.organizationUpdates
          : DEFAULT_PREFERENCES.organizationUpdates,
      subscriptionAlerts:
        typeof parsed.subscriptionAlerts === "boolean"
          ? parsed.subscriptionAlerts
          : DEFAULT_PREFERENCES.subscriptionAlerts,
      theme: ["light", "dark", "system"].includes(parsed.theme)
        ? parsed.theme
        : DEFAULT_PREFERENCES.theme,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
};

const getErrorMessage = (error, fallback) => {
  if (error?.response?.status === 401) {
    return "Your session has expired. Please log in again.";
  }

  if (error?.response?.status === 403) {
    return "You are not authorized to perform this action.";
  }

  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
};

const unwrapProfile = (response) => {
  if (response?.success === false) {
    throw new Error(response.message || "Unable to load your profile.");
  }

  const data = response?.data ?? response;

  if (data?.success === false) {
    throw new Error(data.message || "Unable to load your profile.");
  }

  const profile = data?.data ?? data;

  if (!profile || typeof profile !== "object") {
    throw new Error("The profile response has an unexpected format.");
  }

  return profile;
};

const notificationOptions = [
  {
    key: "emailNotifications",
    title: "Email notifications",
    description: "Receive supported updates through email.",
  },
  {
    key: "platformAlerts",
    title: "Platform alerts",
    description: "Important system events and service alerts.",
  },
  {
    key: "organizationUpdates",
    title: "Organization updates",
    description: "Updates about registered organizations.",
  },
  {
    key: "subscriptionAlerts",
    title: "Subscription alerts",
    description: "Subscription plans and billing-related alerts.",
  },
];

const themeOptions = [
  {
    value: "light",
    title: "Light",
    description: "A bright, clean dashboard.",
  },
  {
    value: "dark",
    title: "Dark",
    description: "A darker appearance for your workspace.",
  },
  {
    value: "system",
    title: "System",
    description: "Follow your device preference.",
  },
];

const tabs = [
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Security", icon: ShieldCheck },
  { id: "appearance", label: "Appearance", icon: Palette },
];

function AdminSettings() {
  const { user } = useAuth();

  const [profile, setProfile] = useState({
    ...INITIAL_PROFILE,
    email: user?.email || "",
  });

  const [preferences, setPreferences] = useState(getStoredPreferences);
  const [password, setPassword] = useState({ ...INITIAL_PASSWORD });

  const [activeTab, setActiveTab] = useState("profile");
  const [feedback, setFeedback] = useState("");
  const [feedbackType, setFeedbackType] = useState("success");

  const [loadingProfile, setLoadingProfile] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPreferences, setSavingPreferences] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const mountedRef = useRef(false);
  const profileRequestRef = useRef(0);
  const profileSavingRef = useRef(false);
  const preferencesSavingRef = useRef(false);
  const passwordSavingRef = useRef(false);

  const showFeedback = useCallback((message, type = "success") => {
    setFeedback(message);
    setFeedbackType(type);
  }, []);

  const loadProfile = useCallback(async () => {
    const requestId = ++profileRequestRef.current;

    setLoadingProfile(true);
    setFeedback("");

    try {
      const response = await getMyProfile();
      const data = unwrapProfile(response);

      if (!mountedRef.current || requestId !== profileRequestRef.current) {
        return;
      }

      setProfile({
        firstName: data.firstName || "",
        lastName: data.lastName || "",
        email: data.email || user?.email || "",
        phone: data.phone || "",
      });
    } catch (error) {
      if (!mountedRef.current || requestId !== profileRequestRef.current) {
        return;
      }

      showFeedback(
        getErrorMessage(error, "Unable to load your profile."),
        "error",
      );
    } finally {
      if (mountedRef.current && requestId === profileRequestRef.current) {
        setLoadingProfile(false);
      }
    }
  }, [showFeedback, user?.email]);

  useEffect(() => {
    mountedRef.current = true;
    loadProfile();

    return () => {
      mountedRef.current = false;
      profileRequestRef.current += 1;
    };
  }, [loadProfile]);

  const updateProfile = (event) => {
    const { name, value } = event.target;

    setProfile((current) => ({
      ...current,
      [name]: value,
    }));

    setFeedback("");
  };

  const updatePassword = (event) => {
    const { name, value } = event.target;

    setPassword((current) => ({
      ...current,
      [name]: value,
    }));

    setFeedback("");
  };

  const updatePreference = (name, value) => {
    setPreferences((current) => ({
      ...current,
      [name]: value,
    }));

    setFeedback("");
  };

  const handleProfileSave = async (event) => {
    event.preventDefault();

    if (profileSavingRef.current) return;

    setFeedback("");

    const firstName = profile.firstName.trim();
    const lastName = profile.lastName.trim();
    const phone = profile.phone.trim();

    if (!firstName || !lastName) {
      showFeedback("First name and last name are required.", "error");
      return;
    }

    if (!phone) {
      showFeedback(
        "Your profile must have a phone number. Please update it before saving.",
        "error",
      );
      return;
    }

    profileSavingRef.current = true;
    setSavingProfile(true);

    try {
      const response = await updateMyProfile({
        firstName,
        lastName,
        phone,
      });

      const data = unwrapProfile(response);

      if (!mountedRef.current) return;

      setProfile({
        firstName: data.firstName || firstName,
        lastName: data.lastName || lastName,
        email: data.email || profile.email,
        phone: data.phone || phone,
      });

      showFeedback("Your profile was updated successfully.");
    } catch (error) {
      if (mountedRef.current) {
        showFeedback(
          getErrorMessage(error, "Unable to update your profile."),
          "error",
        );
      }
    } finally {
      profileSavingRef.current = false;

      if (mountedRef.current) {
        setSavingProfile(false);
      }
    }
  };

  const handlePreferenceSave = (event) => {
    event.preventDefault();

    if (preferencesSavingRef.current) return;

    setFeedback("");
    preferencesSavingRef.current = true;
    setSavingPreferences(true);

    try {
      localStorage.setItem(
        PREFERENCES_KEY,
        JSON.stringify(preferences),
      );

      showFeedback(
        "Preferences saved in this browser. They are not synced to the backend.",
      );
    } catch {
      showFeedback(
        "Unable to save preferences in this browser.",
        "error",
      );
    } finally {
      preferencesSavingRef.current = false;
      setSavingPreferences(false);
    }
  };

  const handlePasswordChange = async (event) => {
    event.preventDefault();

    if (passwordSavingRef.current) return;

    setFeedback("");

    if (!password.currentPassword) {
      showFeedback("Enter your current password.", "error");
      return;
    }

    if (password.newPassword.length < 8) {
      showFeedback(
        "Your new password must contain at least 8 characters.",
        "error",
      );
      return;
    }

    if (password.newPassword.length > 100) {
      showFeedback(
        "Your new password must not exceed 100 characters.",
        "error",
      );
      return;
    }

    if (password.newPassword !== password.confirmPassword) {
      showFeedback(
        "The new password and confirmation do not match.",
        "error",
      );
      return;
    }

    if (password.currentPassword === password.newPassword) {
      showFeedback(
        "Your new password must be different from your current password.",
        "error",
      );
      return;
    }

    passwordSavingRef.current = true;
    setSavingPassword(true);

    try {
      const response = await changePassword({
        currentPassword: password.currentPassword,
        newPassword: password.newPassword,
        confirmPassword: password.confirmPassword,
      });

      if (response?.success === false) {
        throw new Error(
          response.message || "Unable to change your password.",
        );
      }

      if (!mountedRef.current) return;

      setPassword({ ...INITIAL_PASSWORD });
      showFeedback("Your password was changed successfully.");
    } catch (error) {
      if (mountedRef.current) {
        showFeedback(
          getErrorMessage(error, "Unable to change your password."),
          "error",
        );
      }
    } finally {
      passwordSavingRef.current = false;

      if (mountedRef.current) {
        setSavingPassword(false);
      }
    }
  };

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setFeedback("");
  };

  const fullName =
    [profile.firstName, profile.lastName].filter(Boolean).join(" ") ||
    "Platform Administrator";

  return (
    <main className="admin-settings-page">
      <header className="admin-settings-header">
        <div className="admin-settings-header-copy">
          <div className="admin-settings-eyebrow">
            <Settings size={15} />
            ACCOUNT PREFERENCES
          </div>

          <h1>Admin Settings</h1>

          <p>
            Manage your administrator profile, notifications, security,
            and preferences.
          </p>
        </div>

        <Link to="/admin/dashboard" className="admin-settings-back-link">
          <ArrowLeft size={16} />
          Dashboard
        </Link>
      </header>

      <div className="admin-settings-layout">
        <aside className="admin-settings-sidebar">
          <div className="admin-settings-user-card">
            <div className="admin-settings-avatar">
              <UserRound size={25} />
            </div>

            <div className="admin-settings-user-details">
              <strong>{fullName}</strong>
              <span>{profile.email || "Admin account"}</span>

              <span className="admin-settings-role">
                <ShieldCheck size={13} />
                Super Admin
              </span>
            </div>
          </div>

          <nav
            className="admin-settings-tabs"
            aria-label="Settings sections"
          >
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                type="button"
                key={id}
                className={`admin-settings-tab ${
                  activeTab === id ? "active" : ""
                }`}
                onClick={() => handleTabChange(id)}
                aria-current={activeTab === id ? "page" : undefined}
              >
                <Icon size={18} />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </aside>

        <section className="admin-settings-content">
          {feedback && (
            <div
              className={`admin-settings-feedback ${feedbackType}`}
              role={feedbackType === "error" ? "alert" : "status"}
            >
              {feedbackType === "error" ? (
                <AlertCircle size={18} />
              ) : (
                <CheckCircle2 size={18} />
              )}

              <span>{feedback}</span>

              <button
                type="button"
                onClick={() => setFeedback("")}
                aria-label="Dismiss message"
              >
                ×
              </button>
            </div>
          )}

          {activeTab === "profile" && (
            <form
              className="admin-settings-card"
              onSubmit={handleProfileSave}
            >
              <div className="admin-settings-card-heading">
                <div className="admin-settings-heading-icon">
                  <UserRound size={20} />
                </div>

                <div>
                  <h2>Profile Information</h2>
                  <p>Manage the details associated with your account.</p>
                </div>
              </div>

              {loadingProfile ? (
                <div className="admin-settings-loading" role="status">
                  <Loader2
                    size={19}
                    className="admin-settings-spinner"
                  />
                  Loading profile...
                </div>
              ) : (
                <>
                  <div className="admin-settings-form-grid">
                    <label className="admin-settings-field">
                      <span>First name</span>
                      <input
                        name="firstName"
                        value={profile.firstName}
                        onChange={updateProfile}
                        placeholder="Enter first name"
                        autoComplete="given-name"
                        required
                        maxLength={100}
                      />
                    </label>

                    <label className="admin-settings-field">
                      <span>Last name</span>
                      <input
                        name="lastName"
                        value={profile.lastName}
                        onChange={updateProfile}
                        placeholder="Enter last name"
                        autoComplete="family-name"
                        required
                        maxLength={100}
                      />
                    </label>

                    <label className="admin-settings-field full-width">
                      <span>Phone number</span>
                      <input
                        type="tel"
                        name="phone"
                        value={profile.phone}
                        onChange={updateProfile}
                        placeholder="Enter phone number"
                        autoComplete="tel"
                        required
                      />
                    </label>

                    <div className="admin-settings-readonly-field full-width">
                      <span>Email address</span>
                      <strong>{profile.email || "Not available"}</strong>
                      <small>
                        Email changes are not supported by the existing
                        profile-update API.
                      </small>
                    </div>

                    <div className="admin-settings-readonly-field full-width">
                      <span>Account role</span>
                      <strong>Super Admin</strong>
                      <small>
                        Administrator permissions are managed by the platform.
                      </small>
                    </div>
                  </div>

                  <div className="admin-settings-form-footer">
                    <span>Profile changes are saved through the backend.</span>

                    <button
                      type="submit"
                      className="admin-settings-primary-button"
                      disabled={savingProfile}
                    >
                      {savingProfile ? (
                        <Loader2
                          size={16}
                          className="admin-settings-spinner"
                        />
                      ) : (
                        <Save size={16} />
                      )}
                      {savingProfile ? "Saving..." : "Save profile"}
                    </button>
                  </div>
                </>
              )}
            </form>
          )}

          {activeTab === "notifications" && (
            <form
              className="admin-settings-card"
              onSubmit={handlePreferenceSave}
            >
              <div className="admin-settings-card-heading">
                <div className="admin-settings-heading-icon">
                  <Bell size={20} />
                </div>

                <div>
                  <h2>Notification Preferences</h2>
                  <p>
                    Choose which platform updates you want to receive.
                  </p>
                </div>
              </div>

              <div className="admin-settings-options">
                {notificationOptions.map((item) => (
                  <label
                    className="admin-settings-option"
                    key={item.key}
                  >
                    <span className="admin-settings-option-copy">
                      <strong>{item.title}</strong>
                      <small>{item.description}</small>
                    </span>

                    <input
                      type="checkbox"
                      checked={Boolean(preferences[item.key])}
                      onChange={(event) =>
                        updatePreference(item.key, event.target.checked)
                      }
                    />
                  </label>
                ))}
              </div>

              <div className="admin-settings-form-footer">
                <span>
                  Saved locally in this browser, not on the server.
                </span>

                <button
                  type="submit"
                  className="admin-settings-primary-button"
                  disabled={savingPreferences}
                >
                  {savingPreferences ? (
                    <Loader2
                      size={16}
                      className="admin-settings-spinner"
                    />
                  ) : (
                    <Save size={16} />
                  )}
                  {savingPreferences ? "Saving..." : "Save preferences"}
                </button>
              </div>
            </form>
          )}

          {activeTab === "security" && (
            <form
              className="admin-settings-card"
              onSubmit={handlePasswordChange}
            >
              <div className="admin-settings-card-heading">
                <div className="admin-settings-heading-icon">
                  <LockKeyhole size={20} />
                </div>

                <div>
                  <h2>Account Security</h2>
                  <p>
                    Change your password to help protect your account.
                  </p>
                </div>
              </div>

              <div className="admin-settings-security-note">
                <ShieldCheck size={20} />
                <p>
                  Use a unique password with at least 8 characters.
                  Your current password is verified by the backend.
                </p>
              </div>

              <div className="admin-settings-form-grid single-column">
                <label className="admin-settings-field">
                  <span>Current password</span>
                  <input
                    type="password"
                    name="currentPassword"
                    autoComplete="current-password"
                    value={password.currentPassword}
                    onChange={updatePassword}
                    required
                  />
                </label>

                <label className="admin-settings-field">
                  <span>New password</span>
                  <input
                    type="password"
                    name="newPassword"
                    autoComplete="new-password"
                    value={password.newPassword}
                    onChange={updatePassword}
                    minLength={8}
                    maxLength={100}
                    required
                  />
                </label>

                <label className="admin-settings-field">
                  <span>Confirm new password</span>
                  <input
                    type="password"
                    name="confirmPassword"
                    autoComplete="new-password"
                    value={password.confirmPassword}
                    onChange={updatePassword}
                    minLength={8}
                    maxLength={100}
                    required
                  />
                </label>
              </div>

              <div className="admin-settings-form-footer">
                <span>Password changes are verified by the backend.</span>

                <button
                  type="submit"
                  className="admin-settings-primary-button"
                  disabled={savingPassword}
                >
                  {savingPassword ? (
                    <Loader2
                      size={16}
                      className="admin-settings-spinner"
                    />
                  ) : (
                    <LockKeyhole size={16} />
                  )}
                  {savingPassword ? "Updating..." : "Update password"}
                </button>
              </div>
            </form>
          )}

          {activeTab === "appearance" && (
            <form
              className="admin-settings-card"
              onSubmit={handlePreferenceSave}
            >
              <div className="admin-settings-card-heading">
                <div className="admin-settings-heading-icon">
                  <Palette size={20} />
                </div>

                <div>
                  <h2>Appearance</h2>
                  <p>Choose your preferred dashboard appearance.</p>
                </div>
              </div>

              <div className="admin-settings-theme-options">
                {themeOptions.map((theme) => (
                  <label
                    key={theme.value}
                    className={`admin-settings-theme-option ${
                      preferences.theme === theme.value ? "selected" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="theme"
                      value={theme.value}
                      checked={preferences.theme === theme.value}
                      onChange={() =>
                        updatePreference("theme", theme.value)
                      }
                    />

                    <span className="admin-settings-theme-preview">
                      <span />
                      <span />
                      <span />
                    </span>

                    <strong>{theme.title}</strong>
                    <small>{theme.description}</small>
                  </label>
                ))}
              </div>

              <div className="admin-settings-form-footer">
                <span>
                  The preference is saved locally; global theme switching
                  is not yet implemented.
                </span>

                <button
                  type="submit"
                  className="admin-settings-primary-button"
                  disabled={savingPreferences}
                >
                  {savingPreferences ? (
                    <Loader2
                      size={16}
                      className="admin-settings-spinner"
                    />
                  ) : (
                    <Save size={16} />
                  )}
                  {savingPreferences ? "Saving..." : "Save appearance"}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}

export default AdminSettings;
