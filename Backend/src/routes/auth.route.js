const express = require("express");
const passport = require("passport");
const {
  signup,
  verifyEmail,
  resendVerificationEmail,
  login,
  logout,
  getMe,
} = require("../controllers/auth.controller");
const protect = require("../middlewares/auth.middleware");

const router = express.Router();
const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:5173").replace(
  /\/+$/,
  ""
);
const requireGoogleOAuthCredentials = (req, res, next) => {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return res.status(503).json({
      success: false,
      message:
        "Google OAuth is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET on the backend.",
    });
  }

  return next();
};

// Email/Password Auth
router.post("/signup", signup);
router.get("/verify-email", verifyEmail);
router.post("/resend-verification", resendVerificationEmail);
router.post("/login", login);
router.get("/me", protect, getMe);
router.post("/logout", logout);

// ===== Direct OAuth Routes =====

// Google OAuth
router.get(
  "/google",
  requireGoogleOAuthCredentials,
  passport.authenticate("google", {
    scope: ["profile", "email"],
    session: false, // We don't use sessions, stateless
  })
);

router.get(
  "/google/callback",
  requireGoogleOAuthCredentials,
  passport.authenticate("google", {
    failureRedirect: `${frontendUrl}/?error=google_auth_failed`,
    session: false,
  }),
  (req, res) => {
    // Successful authentication - token is attached to user by passport strategy
    const token = req.user._token;

    // Set HttpOnly cookie
    const isProduction = process.env.NODE_ENV === "production";
    res.cookie("token", token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: "/",
    });

    // Redirect to frontend dashboard
    const redirectUrl = `${frontendUrl}/dashboard`;
    res.redirect(redirectUrl);
  }
);

// Facebook OAuth
router.get(
  "/facebook",
  passport.authenticate("facebook", {
    scope: ["email", "public_profile"],
    session: false,
  })
);

router.get(
  "/facebook/callback",
  passport.authenticate("facebook", {
    failureRedirect: `${frontendUrl}/?error=facebook_auth_failed`,
    session: false,
  }),
  (req, res) => {
    // Successful authentication - token is attached to user by passport strategy
    const token = req.user._token;

    // Set HttpOnly cookie
    const isProduction = process.env.NODE_ENV === "production";
    res.cookie("token", token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: "/",
    });

    // Redirect to frontend dashboard
    const redirectUrl = `${frontendUrl}/dashboard`;
    res.redirect(redirectUrl);
  }
);

// OAuth logout (clears cookie)
router.post("/oauth/logout", (req, res) => {
  const isProduction = process.env.NODE_ENV === "production";
  res.clearCookie("token", {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
  });
  res.status(200).json({ success: true, message: "Logged out successfully" });
});

// Check OAuth status (for frontend to know if user is authenticated via cookie)
router.get("/oauth/status", protect, (req, res) => {
  res.status(200).json({
    success: true,
    message: "Authenticated",
    data: {
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        isEmailVerified: req.user.isEmailVerified,
        currentPlan: req.user.currentPlan,
      },
    },
  });
});

module.exports = router;