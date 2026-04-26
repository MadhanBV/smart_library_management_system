import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { authApi } from "../api/client";
import Alert from "../components/Alert";
import Button from "../components/Button";

const AUTH_USERS_STORAGE_KEY = "pu_auth_users_v1";
const CAPTCHA_LENGTH = 5;
const CAPTCHA_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function buildCaptcha(length = CAPTCHA_LENGTH) {
  return Array.from({ length }, () =>
    CAPTCHA_ALPHABET[Math.floor(Math.random() * CAPTCHA_ALPHABET.length)]
  ).join("");
}

function getRegisteredUsers() {
  try {
    const parsed = JSON.parse(localStorage.getItem(AUTH_USERS_STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRegisteredUsers(users) {
  localStorage.setItem(AUTH_USERS_STORAGE_KEY, JSON.stringify(users));
}

function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

function normalizeMobile(value) {
  return String(value || "").replace(/\D/g, "").slice(0, 10);
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(value));
}

function isValidMobile(value) {
  return /^\d{10}$/.test(normalizeMobile(value));
}

function getNormalizedContact(method, form) {
  return method === "email" ? normalizeEmail(form.email) : normalizeMobile(form.mobile);
}

function normalizeUniversityId(value) {
  return String(value || "").trim().toUpperCase();
}

function getPasswordStrength(password) {
  let score = 0;

  if (password.length >= 8) {
    score += 1;
  }

  if (/[A-Z]/.test(password)) {
    score += 1;
  }

  if (/[0-9]/.test(password)) {
    score += 1;
  }

  if (/[^A-Za-z0-9]/.test(password)) {
    score += 1;
  }

  if (score <= 1) {
    return {
      label: "Needs work",
      tone: "bg-red-500",
      text: "text-red-600",
      width: "25%",
    };
  }

  if (score === 2) {
    return {
      label: "Fair",
      tone: "bg-amber-500",
      text: "text-amber-600",
      width: "50%",
    };
  }

  if (score === 3) {
    return {
      label: "Strong",
      tone: "bg-sky-500",
      text: "text-sky-600",
      width: "75%",
    };
  }

  return {
    label: "Excellent",
    tone: "bg-emerald-500",
    text: "text-emerald-600",
    width: "100%",
  };
}

function buildFullName(firstName, lastName) {
  return `${String(firstName || "").trim()} ${String(lastName || "").trim()}`.trim();
}

function Field({ label, required, error, hint, children }) {
  return (
    <label className="block">
      <div className="mb-2 flex items-center gap-1">
        <span className="text-sm font-semibold text-slate-900">{label}</span>
        {required ? <span className="text-red-500">*</span> : null}
      </div>
      {children}
      {hint ? <p className="mt-2 text-xs text-slate-500">{hint}</p> : null}
      {error ? <p className="mt-2 text-sm font-medium text-red-600">{error}</p> : null}
    </label>
  );
}

function SegmentedControl({ value, onChange, options }) {
  return (
    <div className="grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-50 p-1">
      {options.map((option) => {
        const active = value === option.value;

        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              active
                ? "bg-white text-primary-700 shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function TextInput({
  value,
  onChange,
  type = "text",
  placeholder,
  icon,
  rightSlot,
  disabled,
  autoComplete,
  inputMode,
  maxLength,
}) {
  return (
    <div className="relative">
      {icon ? (
        <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
          {icon}
        </div>
      ) : null}
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete={autoComplete}
        inputMode={inputMode}
        maxLength={maxLength}
        className={`w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 placeholder-slate-400 shadow-sm transition focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-100 disabled:cursor-not-allowed disabled:bg-slate-50 ${
          icon ? "pl-11" : ""
        } ${rightSlot ? "pr-28" : ""}`}
      />
      {rightSlot ? <div className="absolute right-3 top-1/2 -translate-y-1/2">{rightSlot}</div> : null}
    </div>
  );
}

function CaptchaBlock({ challenge, value, onChange, onRefresh, disabled }) {
  return (
    <div className="grid gap-3 lg:grid-cols-[0.95fr_1.05fr]">
      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              Security Check
            </p>
            <p className="mt-2 font-mono text-2xl font-bold tracking-[0.32em] text-primary-700">
              {challenge}
            </p>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            disabled={disabled}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-primary-300 hover:text-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Refresh captcha"
          >
            <RefreshIcon />
          </button>
        </div>
      </div>

      <Field
        label="Enter Captcha"
        required
        hint="Type the characters exactly as shown above."
      >
        <TextInput
          value={value}
          onChange={onChange}
          placeholder="Enter captcha"
          autoComplete="off"
          disabled={disabled}
        />
      </Field>
    </div>
  );
}

function UniversityMark() {
  return (
    <div className="flex items-start gap-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
        <svg viewBox="0 0 88 118" className="h-24 w-20 text-primary-900" fill="none">
          <path d="M44 10c5 8 13 12 20 14-8 1-16-1-23-7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <path d="M36 18c6 8 15 11 24 12-9 2-19 1-28-6" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <path d="M31 28c7 8 17 10 28 10-10 3-22 3-31-4" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <path d="M28 39c8 7 18 8 30 7-11 4-23 5-33-1" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <path d="M26 51c9 6 20 7 32 5-12 5-25 6-35 0" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <path d="M25 64c10 5 21 5 33 3-12 6-26 7-36 2" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <path d="M25 78c9 4 18 5 28 5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <path d="M30 92h28" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <path d="M24 102h40" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </div>

      <div className="pt-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary-600">
          PRESIDENCY UNIVERSITY
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-900">
          Library Access Portal
        </h1>
        <p className="mt-3 max-w-xl text-[15px] leading-7 text-slate-600">
          Create your student access profile once, then sign in securely with your email
          address or mobile number.
        </p>
      </div>
    </div>
  );
}

function AuthModeButton({ active, onClick, title, description }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border px-4 py-3 text-left transition ${
        active
          ? "border-primary-500 bg-primary-50 shadow-sm"
          : "border-slate-200 bg-white hover:border-primary-200"
      }`}
    >
      <p className={`text-sm font-semibold ${active ? "text-primary-700" : "text-slate-900"}`}>
        {title}
      </p>
      <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
    </button>
  );
}

function MailIcon() {
  return (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7l9 6 9-6M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.3a2 2 0 011.9 1.4l1 3a2 2 0 01-.45 2.05l-1.5 1.5a16 16 0 006.5 6.5l1.5-1.5a2 2 0 012.05-.45l3 1A2 2 0 0121 15.7V19a2 2 0 01-2 2h-1C9.7 21 3 14.3 3 6V5z" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 14a4 4 0 10-8 0m8 0a4 4 0 01-8 0m8 0c2.67 1.33 4 3 4 5v1H4v-1c0-2 1.33-3.67 4-5" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-7a2 2 0 00-2-2H6a2 2 0 00-2 2v7a2 2 0 002 2zm3-11V7a3 3 0 116 0v3" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3l18 18" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.58 10.58A2 2 0 0013.42 13.42M9.88 5.08A10.94 10.94 0 0112 5c6 0 9.5 7 9.5 7a16.18 16.18 0 01-4 4.78M6.1 6.1C4.01 7.5 2.5 12 2.5 12s3.5 7 9.5 7c1.76 0 3.34-.42 4.73-1.06" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h5M20 20v-5h-5M5.8 18.2A9 9 0 003.2 12a9 9 0 0115.3-6.4L20 9M4 15l1.5 3.2A9 9 0 0020.8 12" />
    </svg>
  );
}

export default function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [checkingSession, setCheckingSession] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [loginMethod, setLoginMethod] = useState("email");
  const [loginCaptcha, setLoginCaptcha] = useState(buildCaptcha());
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginForm, setLoginForm] = useState({
    email: "",
    mobile: "",
    password: "",
    captcha: "",
  });

  const [signupMethod, setSignupMethod] = useState("email");
  const [signupCaptcha, setSignupCaptcha] = useState(buildCaptcha());
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showSignupConfirmPassword, setShowSignupConfirmPassword] = useState(false);
  const [contactVerified, setContactVerified] = useState(false);
  const [contactVerifyMessage, setContactVerifyMessage] = useState("");
  const [signupForm, setSignupForm] = useState({
    firstName: "",
    lastName: "",
    universityId: "",
    email: "",
    mobile: "",
    password: "",
    confirmPassword: "",
    captcha: "",
    consent: false,
  });

  useEffect(() => {
    let active = true;

    async function verifyExistingSession() {
      const sessionId = localStorage.getItem("sessionId");

      if (!sessionId) {
        if (active) {
          setCheckingSession(false);
        }
        return;
      }

      try {
        const response = await authApi.verifySession();

        if (!active) {
          return;
        }

        if (response.data.success) {
          navigate("/");
          return;
        }
      } catch (sessionError) {
        console.error("Session verification failed:", sessionError);
      }

      localStorage.removeItem("sessionId");
      localStorage.removeItem("studentInfo");

      if (active) {
        setCheckingSession(false);
      }
    }

    verifyExistingSession();

    return () => {
      active = false;
    };
  }, [navigate]);

  const signupContactValue = signupMethod === "email" ? signupForm.email : signupForm.mobile;
  const loginIdentifierValue = loginMethod === "email" ? loginForm.email : loginForm.mobile;
  const passwordStrength = useMemo(
    () => getPasswordStrength(signupForm.password),
    [signupForm.password]
  );

  const handleSignupMethodChange = (nextMethod) => {
    setSignupMethod(nextMethod);
    setContactVerified(false);
    setContactVerifyMessage("");
    setError("");
    setSuccess("");
  };

  const handleLoginMethodChange = (nextMethod) => {
    setLoginMethod(nextMethod);
    setError("");
    setSuccess("");
  };

  const handleSignupChange = (field, value) => {
    setSignupForm((current) => ({
      ...current,
      [field]: value,
    }));

    if (
      (signupMethod === "email" && field === "email") ||
      (signupMethod === "mobile" && field === "mobile")
    ) {
      setContactVerified(false);
      setContactVerifyMessage("");
    }
  };

  const handleLoginChange = (field, value) => {
    setLoginForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleVerifyContact = () => {
    const valid =
      signupMethod === "email"
        ? isValidEmail(signupForm.email)
        : isValidMobile(signupForm.mobile);

    if (!valid) {
      setContactVerified(false);
      setContactVerifyMessage(
        signupMethod === "email"
          ? "Enter a valid email address before verification."
          : "Enter a valid 10-digit mobile number before verification."
      );
      return;
    }

    const users = getRegisteredUsers();
    const normalizedContact = getNormalizedContact(signupMethod, signupForm);
    const duplicate = users.some((user) =>
      signupMethod === "email"
        ? normalizeEmail(user.email) === normalizedContact
        : normalizeMobile(user.mobile) === normalizedContact
    );

    if (duplicate) {
      setContactVerified(false);
      setContactVerifyMessage(
        signupMethod === "email"
          ? "This email address is already registered."
          : "This mobile number is already registered."
      );
      return;
    }

    setContactVerified(true);
    setContactVerifyMessage(
      signupMethod === "email"
        ? "Email format verified successfully."
        : "Mobile number format verified successfully."
    );
  };

  const resetSignupForm = () => {
    setSignupForm({
      firstName: "",
      lastName: "",
      universityId: "",
      email: "",
      mobile: "",
      password: "",
      confirmPassword: "",
      captcha: "",
      consent: false,
    });
    setContactVerified(false);
    setContactVerifyMessage("");
    setSignupCaptcha(buildCaptcha());
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const firstName = signupForm.firstName.trim();
    const lastName = signupForm.lastName.trim();
    const universityId = normalizeUniversityId(signupForm.universityId);
    const normalizedContact = getNormalizedContact(signupMethod, signupForm);
    const captchaMatches =
      signupForm.captcha.trim().toUpperCase() === signupCaptcha.toUpperCase();

    if (!firstName || !lastName) {
      setError("Enter both first name and last name to continue.");
      return;
    }

    if (!universityId) {
      setError("Enter your student ID to continue.");
      return;
    }

    if (universityId.length < 2) {
      setError("Student ID is too short.");
      return;
    }

    if (!contactVerified) {
      setError(
        signupMethod === "email"
          ? "Verify the email address before creating the account."
          : "Verify the mobile number before creating the account."
      );
      return;
    }

    if (!signupForm.password || signupForm.password.length < 8) {
      setError("Create a password with at least 8 characters.");
      return;
    }

    if (signupForm.password !== signupForm.confirmPassword) {
      setError("Password and confirm password do not match.");
      return;
    }

    if (!captchaMatches) {
      setError("Captcha verification failed. Please try again.");
      setSignupCaptcha(buildCaptcha());
      setSignupForm((current) => ({ ...current, captcha: "" }));
      return;
    }

    if (!signupForm.consent) {
      setError("Please confirm that the registration details belong to you.");
      return;
    }

    const users = getRegisteredUsers();
    const alreadyRegistered = users.some((user) =>
      signupMethod === "email"
        ? normalizeEmail(user.email) === normalizedContact
        : normalizeMobile(user.mobile) === normalizedContact
    );

    if (alreadyRegistered) {
      setError(
        signupMethod === "email"
          ? "An account already exists for this email address."
          : "An account already exists for this mobile number."
      );
      return;
    }

    const studentIdAlreadyUsed = users.some(
      (user) => normalizeUniversityId(user.universityId) === universityId
    );

    if (studentIdAlreadyUsed) {
      setError("This student ID is already registered.");
      return;
    }

    const fullName = buildFullName(firstName, lastName);
    const nextUser = {
      universityId,
      firstName,
      lastName,
      name: fullName,
      email: signupMethod === "email" ? normalizedContact : "",
      mobile: signupMethod === "mobile" ? normalizedContact : "",
      password: signupForm.password,
      createdAt: new Date().toISOString(),
      preferredLogin: signupMethod,
    };

    saveRegisteredUsers([...users, nextUser]);

    setLoginMethod(signupMethod);
    setLoginForm({
      email: signupMethod === "email" ? normalizedContact : "",
      mobile: signupMethod === "mobile" ? normalizedContact : "",
      password: "",
      captcha: "",
    });
    setMode("login");
    setLoginCaptcha(buildCaptcha());
    setSuccess(
      `Registration complete for ${fullName} (${universityId}). Sign in using your ${
        signupMethod === "email" ? "email address" : "mobile number"
      }.`
    );
    resetSignupForm();
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    const normalizedContact = getNormalizedContact(loginMethod, loginForm);
    const captchaMatches =
      loginForm.captcha.trim().toUpperCase() === loginCaptcha.toUpperCase();

    if (
      (loginMethod === "email" && !isValidEmail(loginForm.email)) ||
      (loginMethod === "mobile" && !isValidMobile(loginForm.mobile))
    ) {
      setError(
        loginMethod === "email"
          ? "Enter a valid email address to sign in."
          : "Enter a valid 10-digit mobile number to sign in."
      );
      setLoading(false);
      return;
    }

    if (!loginForm.password) {
      setError("Enter your password to continue.");
      setLoading(false);
      return;
    }

    if (!captchaMatches) {
      setError("Captcha verification failed. Please try again.");
      setLoginCaptcha(buildCaptcha());
      setLoginForm((current) => ({ ...current, captcha: "" }));
      setLoading(false);
      return;
    }

    try {
      const users = getRegisteredUsers();
      const matchedUser = users.find((user) =>
        loginMethod === "email"
          ? normalizeEmail(user.email) === normalizedContact
          : normalizeMobile(user.mobile) === normalizedContact
      );

      if (!matchedUser) {
        setError(
          loginMethod === "email"
            ? "No registered account was found for this email address."
            : "No registered account was found for this mobile number."
        );
        setLoginCaptcha(buildCaptcha());
        setLoginForm((current) => ({ ...current, captcha: "" }));
        return;
      }

      if (matchedUser.password !== loginForm.password) {
        setError("The password you entered is incorrect.");
        setLoginCaptcha(buildCaptcha());
        setLoginForm((current) => ({ ...current, captcha: "" }));
        return;
      }

      const response = await authApi.login(matchedUser.universityId, matchedUser.password);

      if (!response.data.success) {
        setError(response.data.message || "Login failed. Please try again.");
        return;
      }

      localStorage.setItem("sessionId", response.data.sessionId);
      localStorage.setItem(
        "studentInfo",
        JSON.stringify({
          rollNumber: matchedUser.universityId,
          universityId: matchedUser.universityId,
          firstName: matchedUser.firstName,
          lastName: matchedUser.lastName,
          name: matchedUser.name,
          email: matchedUser.email,
          mobile: matchedUser.mobile,
          preferredLogin: loginMethod,
        })
      );

      const updatedUsers = users.map((user) =>
        user.universityId === matchedUser.universityId
          ? {
              ...user,
              lastLoginAt: new Date().toISOString(),
            }
          : user
      );
      saveRegisteredUsers(updatedUsers);

      navigate("/");
    } catch (loginError) {
      setError(loginError.response?.data?.message || "Connection error. Please try again.");
      console.error("Login error:", loginError);
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-primary-50">
        <div className="flex min-h-screen items-center justify-center px-4">
          <div className="rounded-2xl border border-slate-200 bg-white px-8 py-10 text-center shadow-soft">
            <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-primary-100 border-t-primary-600" />
            <p className="mt-4 text-sm font-medium text-slate-600">
              Preparing your Presidency University access portal...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-primary-50">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col justify-center px-4 py-8 sm:px-6 lg:grid lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:px-8">
        <section className="mb-10 lg:mb-0 lg:pr-4">
          <UniversityMark />

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-600">
                Student Onboarding
              </p>
              <h2 className="mt-2 text-xl font-bold tracking-tight text-slate-900">
                Register once
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                New students can create an access profile with their name, email address
                or mobile number, password, and captcha verification.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-600">
                Secure Sign In
              </p>
              <h2 className="mt-2 text-xl font-bold tracking-tight text-slate-900">
                Clean and quick
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Sign in using the same contact method you registered with and complete the
                captcha check to continue.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-600">
                Library Access
              </p>
              <h2 className="mt-2 text-xl font-bold tracking-tight text-slate-900">
                Dashboard ready
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                After sign in, students can move directly into the live seat dashboard and
                seat allocation flow.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-600">
                University Identity
              </p>
              <h2 className="mt-2 text-xl font-bold tracking-tight text-slate-900">
                Presidency University
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Purpose-built for your university library workflow with a calm, student-friendly
                sign-in experience.
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-elevated sm:p-8">
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-6">
            <div className="flex flex-col gap-3 sm:flex-row">
              <AuthModeButton
                active={mode === "login"}
                onClick={() => {
                  setMode("login");
                  setError("");
                  setSuccess("");
                }}
                title="Sign In"
                description="Access your library portal"
              />
              <AuthModeButton
                active={mode === "signup"}
                onClick={() => {
                  setMode("signup");
                  setError("");
                  setSuccess("");
                }}
                title="Create Account"
                description="Register as a first-time student"
              />
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-600">
                {mode === "login" ? "Student Sign In" : "First-Time Registration"}
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                {mode === "login"
                  ? "Welcome back to the library portal"
                  : "Create your student access profile"}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {mode === "login"
                  ? "Use your registered email address or mobile number together with your password and captcha."
                  : "Register with your name, a verified contact method, and a secure password."}
              </p>
            </div>
          </div>

          {error ? <Alert message={error} type="error" className="mt-6" /> : null}
          {success ? <Alert message={success} type="success" className="mt-6" /> : null}

          {mode === "login" ? (
            <form onSubmit={handleLogin} className="mt-6 space-y-6">
              <Field label="Login Method" hint="Choose the same contact method used during registration.">
                <SegmentedControl
                  value={loginMethod}
                  onChange={handleLoginMethodChange}
                  options={[
                    { label: "Email Address", value: "email" },
                    { label: "Mobile Number", value: "mobile" },
                  ]}
                />
              </Field>

              <Field
                label={loginMethod === "email" ? "Email Address" : "Mobile Number"}
                required
              >
                <TextInput
                  value={loginMethod === "email" ? loginForm.email : loginForm.mobile}
                  onChange={(event) =>
                    handleLoginChange(
                      loginMethod === "email" ? "email" : "mobile",
                      loginMethod === "email"
                        ? event.target.value
                        : normalizeMobile(event.target.value)
                    )
                  }
                  placeholder={
                    loginMethod === "email"
                      ? "student@presidencyuniversity.in"
                      : "Enter 10-digit mobile number"
                  }
                  autoComplete={loginMethod === "email" ? "email" : "tel"}
                  icon={loginMethod === "email" ? <MailIcon /> : <PhoneIcon />}
                  inputMode={loginMethod === "email" ? "email" : "numeric"}
                  maxLength={loginMethod === "email" ? 80 : 10}
                  disabled={loading}
                />
              </Field>

              <Field label="Password" required>
                <TextInput
                  value={loginForm.password}
                  onChange={(event) => handleLoginChange("password", event.target.value)}
                  placeholder="Enter your password"
                  type={showLoginPassword ? "text" : "password"}
                  autoComplete="current-password"
                  icon={<LockIcon />}
                  disabled={loading}
                  rightSlot={
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword((current) => !current)}
                      className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition hover:text-slate-700"
                    >
                      {showLoginPassword ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  }
                />
              </Field>

              <CaptchaBlock
                challenge={loginCaptcha}
                value={loginForm.captcha}
                onChange={(event) => handleLoginChange("captcha", event.target.value)}
                onRefresh={() => setLoginCaptcha(buildCaptcha())}
                disabled={loading}
              />

              <Button
                type="submit"
                loading={loading}
                disabled={!loginIdentifierValue || !loginForm.password || !loginForm.captcha}
                className="w-full"
              >
                {loading ? "Signing in..." : "Sign In to Library"}
              </Button>

              <p className="text-center text-sm text-slate-500">
                First time here?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setError("");
                    setSuccess("");
                  }}
                  className="font-semibold text-primary-700 transition hover:text-primary-800"
                >
                  Create your account
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="mt-6 space-y-6">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="First Name" required>
                  <TextInput
                    value={signupForm.firstName}
                    onChange={(event) => handleSignupChange("firstName", event.target.value)}
                    placeholder="Enter first name"
                    autoComplete="given-name"
                    icon={<UserIcon />}
                    disabled={loading}
                  />
                </Field>

                <Field label="Last Name" required>
                  <TextInput
                    value={signupForm.lastName}
                    onChange={(event) => handleSignupChange("lastName", event.target.value)}
                    placeholder="Enter last name"
                    autoComplete="family-name"
                    icon={<UserIcon />}
                    disabled={loading}
                  />
                </Field>
              </div>

              <Field
                label="Student ID"
                required
                hint="Enter your official university/student ID exactly as assigned."
              >
                <TextInput
                  value={signupForm.universityId}
                  onChange={(event) =>
                    handleSignupChange("universityId", event.target.value.toUpperCase())
                  }
                  placeholder="For example: PU240123"
                  autoComplete="off"
                  icon={<UserIcon />}
                  maxLength={32}
                  disabled={loading}
                />
              </Field>

              <Field label="Registration Method" hint="Choose whether you want to register with email or mobile.">
                <SegmentedControl
                  value={signupMethod}
                  onChange={handleSignupMethodChange}
                  options={[
                    { label: "Email Address", value: "email" },
                    { label: "Mobile Number", value: "mobile" },
                  ]}
                />
              </Field>

              <Field
                label={signupMethod === "email" ? "Email Address" : "Mobile Number"}
                required
                hint={
                  signupMethod === "email"
                    ? "Use an active email address for future access."
                    : "Use a 10-digit number that belongs to you."
                }
                error={!contactVerified && contactVerifyMessage ? contactVerifyMessage : ""}
              >
                <TextInput
                  value={signupContactValue}
                  onChange={(event) =>
                    handleSignupChange(
                      signupMethod === "email" ? "email" : "mobile",
                      signupMethod === "email"
                        ? event.target.value
                        : normalizeMobile(event.target.value)
                    )
                  }
                  placeholder={
                    signupMethod === "email"
                      ? "student@presidencyuniversity.in"
                      : "Enter 10-digit mobile number"
                  }
                  autoComplete={signupMethod === "email" ? "email" : "tel"}
                  icon={signupMethod === "email" ? <MailIcon /> : <PhoneIcon />}
                  inputMode={signupMethod === "email" ? "email" : "numeric"}
                  maxLength={signupMethod === "email" ? 80 : 10}
                  disabled={loading}
                  rightSlot={
                    contactVerified ? (
                      <div className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">
                        <CheckIcon />
                        Verified
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleVerifyContact}
                        className="rounded-lg border border-primary-200 bg-primary-50 px-3 py-2 text-sm font-semibold text-primary-700 transition hover:border-primary-300 hover:bg-primary-100"
                      >
                        Verify
                      </button>
                    )
                  }
                />
              </Field>

              {contactVerified && contactVerifyMessage ? (
                <p className="mt-[-12px] text-sm font-medium text-emerald-600">
                  {contactVerifyMessage}
                </p>
              ) : null}

              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  label="Password"
                  required
                  hint="Use at least 8 characters, including a number and uppercase letter."
                >
                  <TextInput
                    value={signupForm.password}
                    onChange={(event) => handleSignupChange("password", event.target.value)}
                    placeholder="Create password"
                    type={showSignupPassword ? "text" : "password"}
                    autoComplete="new-password"
                    icon={<LockIcon />}
                    disabled={loading}
                    rightSlot={
                      <button
                        type="button"
                        onClick={() => setShowSignupPassword((current) => !current)}
                        className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition hover:text-slate-700"
                      >
                        {showSignupPassword ? <EyeOffIcon /> : <EyeIcon />}
                      </button>
                    }
                  />

                  <div className="mt-3">
                    <div className="h-2 rounded-full bg-slate-100">
                      <div
                        className={`h-2 rounded-full ${passwordStrength.tone}`}
                        style={{ width: passwordStrength.width }}
                      />
                    </div>
                    <p className={`mt-2 text-xs font-semibold ${passwordStrength.text}`}>
                      Password strength: {passwordStrength.label}
                    </p>
                  </div>
                </Field>

                <Field label="Confirm Password" required>
                  <TextInput
                    value={signupForm.confirmPassword}
                    onChange={(event) => handleSignupChange("confirmPassword", event.target.value)}
                    placeholder="Re-enter password"
                    type={showSignupConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    icon={<LockIcon />}
                    disabled={loading}
                    rightSlot={
                      <button
                        type="button"
                        onClick={() => setShowSignupConfirmPassword((current) => !current)}
                        className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition hover:text-slate-700"
                      >
                        {showSignupConfirmPassword ? <EyeOffIcon /> : <EyeIcon />}
                      </button>
                    }
                  />
                </Field>
              </div>

              <CaptchaBlock
                challenge={signupCaptcha}
                value={signupForm.captcha}
                onChange={(event) => handleSignupChange("captcha", event.target.value)}
                onRefresh={() => setSignupCaptcha(buildCaptcha())}
                disabled={loading}
              />

              <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <input
                  type="checkbox"
                  checked={signupForm.consent}
                  onChange={(event) => handleSignupChange("consent", event.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm leading-6 text-slate-600">
                  I confirm that the registration details belong to me and may be used for
                  Presidency University library access.
                </span>
              </label>

              <Button
                type="submit"
                loading={loading}
                disabled={
                  !signupForm.firstName ||
                  !signupForm.lastName ||
                  !signupForm.universityId.trim() ||
                  !signupContactValue ||
                  !signupForm.password ||
                  !signupForm.confirmPassword ||
                  !signupForm.captcha ||
                  !signupForm.consent
                }
                className="w-full"
              >
                Create Student Account
              </Button>

              <p className="text-center text-sm text-slate-500">
                Already registered?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError("");
                    setSuccess("");
                  }}
                  className="font-semibold text-primary-700 transition hover:text-primary-800"
                >
                  Sign in here
                </button>
              </p>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
