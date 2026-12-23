import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authController } from '../controllers/authController.js';
import { validate } from '../middleware/validate.js';
import { registerSchema, loginSchema, emailSchema, resetSchema, setupAccountSchema } from '../validators/index.js';
export default function authRoutes(deps) {
  const router = Router();
  const controller = authController(deps);
  const limited = rateLimit({
    windowMs: 15 * 60000,
    limit: deps.config.nodeEnv === 'test' ? 1000 : 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many attempts. Try again in 15 minutes.' }
  });
  const emailLimited = rateLimit({
    windowMs: 15 * 60000,
    limit: deps.config.nodeEnv === 'test' ? 1000 : 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Please wait before requesting another email.' }
  });
  router.get('/session', controller.session);
  router.post('/register', limited, validate(registerSchema.omit({ password: true }).strict()), controller.register);
  router.post('/login', limited, validate(loginSchema), controller.login);
  router.post('/logout', controller.logout);
  router.post('/forgot-password', emailLimited, validate(emailSchema), controller.forgot);
  router.post('/reset-password', limited, validate(resetSchema), controller.reset);
  router.get('/setup-account', limited, controller.verifySetupToken);
  router.post('/setup-account', limited, validate(setupAccountSchema), controller.setupAccount);
  return router;
}
