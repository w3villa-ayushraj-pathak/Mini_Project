const passport = require("passport");
const { Strategy: GoogleStrategy } = require("passport-google-oauth20");
const { Strategy: FacebookStrategy } = require("passport-facebook");
const User = require("../models/user.model.js");
const generateToken = require("../utils/generateToken.util.js");
const backendUrl = (process.env.BACKEND_URL || "http://localhost:3000").replace(
  /\/+$/,
  ""
);

// Serialize user for session (required for OAuth flow)
passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

// Google Strategy
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: `${backendUrl}/api/auth/google/callback`,
        scope: ["profile", "email"],
        passReqToCallback: true,
      },
      async (req, accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value?.toLowerCase().trim();
          const name = profile.displayName || email?.split("@")[0];
          const picture = profile.photos?.[0]?.value || "";
          const googleId = profile.id;

          if (!email) {
            return done(new Error("Email not provided by Google"), null);
          }

          // Find or create user
          let user = await User.findOne({ email });

          if (!user) {
            // Create new user
            user = await User.create({
              name,
              email,
              isEmailVerified: true,
              authProviders: {
                local: { enabled: false },
                google: { id: googleId, email },
                facebook: { id: null, email: null },
              },
              profileImage: {
                url: picture,
                publicId: "",
              },
            });
          } else {
            // Update existing user with Google info if not linked
            let updated = false;

            if (!user.authProviders?.google?.id) {
              user.authProviders.google = { id: googleId, email };
              updated = true;
            }

            if (!user.isEmailVerified) {
              user.isEmailVerified = true;
              updated = true;
            }

            if (picture && !user.profileImage?.url) {
              user.profileImage.url = picture;
              updated = true;
            }

            if (updated) {
              await user.save();
            }
          }

          // Generate token and attach to user object for callback handler
          const token = generateToken({
            userId: user._id,
            role: user.role,
          });

          user._token = token; // Attach token for callback
          return done(null, user);
        } catch (error) {
          return done(error, null);
        }
      }
    )
  );
}

// Facebook Strategy
if (process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET) {
  passport.use(
    new FacebookStrategy(
      {
        clientID: process.env.FACEBOOK_APP_ID,
        clientSecret: process.env.FACEBOOK_APP_SECRET,
        callbackURL: `${backendUrl}/api/auth/facebook/callback`,
        profileFields: ["id", "displayName", "photos", "email"],
        passReqToCallback: true,
      },
      async (req, accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value?.toLowerCase().trim();
          const name = profile.displayName || email?.split("@")[0];
          const picture = profile.photos?.[0]?.value || "";
          const facebookId = profile.id;

          if (!email) {
            return done(new Error("Email not provided by Facebook"), null);
          }

          // Find or create user
          let user = await User.findOne({ email });

          if (!user) {
            // Create new user
            user = await User.create({
              name,
              email,
              isEmailVerified: true,
              authProviders: {
                local: { enabled: false },
                google: { id: null, email: null },
                facebook: { id: facebookId, email },
              },
              profileImage: {
                url: picture,
                publicId: "",
              },
            });
          } else {
            // Update existing user with Facebook info if not linked
            let updated = false;

            if (!user.authProviders?.facebook?.id) {
              user.authProviders.facebook = { id: facebookId, email };
              updated = true;
            }

            if (!user.isEmailVerified) {
              user.isEmailVerified = true;
              updated = true;
            }

            if (picture && !user.profileImage?.url) {
              user.profileImage.url = picture;
              updated = true;
            }

            if (updated) {
              await user.save();
            }
          }

          // Generate token and attach to user object for callback handler
          const token = generateToken({
            userId: user._id,
            role: user.role,
          });

          user._token = token; // Attach token for callback
          return done(null, user);
        } catch (error) {
          return done(error, null);
        }
      }
    )
  );
}

module.exports = passport;