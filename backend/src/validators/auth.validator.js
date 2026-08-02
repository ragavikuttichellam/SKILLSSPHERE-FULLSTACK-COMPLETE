const Joi = require('joi');

const password = Joi.string()
  .min(8)
  .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)
  .messages({
    'string.pattern.base': 'Password must include at least one uppercase letter, one lowercase letter, and one number',
    'string.min': 'Password must be at least 8 characters long',
  });

const registerSchema = Joi.object({
  firstName: Joi.string().trim().min(1).max(50).required(),
  lastName: Joi.string().trim().min(1).max(50).required(),
  email: Joi.string().trim().lowercase().email().required(),
  password: password.required(),
  role: Joi.string().valid('student', 'instructor').default('student'), // admin accounts are never self-registered
});

const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().required(),
});

const forgotPasswordSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
});

const resetPasswordSchema = Joi.object({
  token: Joi.string().required(),
  password: password.required(),
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: password.required(),
});

const updateProfileSchema = Joi.object({
  firstName: Joi.string().trim().min(1).max(50),
  lastName: Joi.string().trim().min(1).max(50),
  bio: Joi.string().max(500).allow(''),
  headline: Joi.string().max(120).allow(''),
  location: Joi.string().max(120).allow(''),
  skills: Joi.array().items(Joi.string().trim()),
  socialLinks: Joi.object({
    linkedin: Joi.string().uri().allow(''),
    github: Joi.string().uri().allow(''),
    twitter: Joi.string().uri().allow(''),
    website: Joi.string().uri().allow(''),
  }),
}).min(1);

const resendVerificationSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
});

// Password is optional at the schema level because Google-OAuth accounts have
// none to confirm — the controller enforces it as required for local accounts.
const deleteAccountSchema = Joi.object({
  password: Joi.string().allow(''),
  confirm: Joi.string().valid('DELETE').required().messages({
    'any.only': 'Type DELETE to confirm account deletion.',
  }),
});

module.exports = {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  updateProfileSchema,
  resendVerificationSchema,
  deleteAccountSchema,
};
