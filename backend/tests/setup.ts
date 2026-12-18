process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-that-is-at-least-32-characters-long';
process.env.FRONTEND_ORIGIN = 'http://localhost:5173';
process.env.COOKIE_NAME = 'civicpulse_token';
process.env.CSRF_COOKIE_NAME = 'civicpulse_csrf';
process.env.COOKIE_SECURE = 'false';
process.env.COOKIE_SAME_SITE = 'lax';
