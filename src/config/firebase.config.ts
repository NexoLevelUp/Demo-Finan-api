import { registerAs } from '@nestjs/config';

export default registerAs('firebase', () => ({
  projectId: process.env.FIREBASE_PROJECT_ID,
  serviceAccountPath: process.env.FIREBASE_SERVICE_ACCOUNT_PATH,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  webApiKey: process.env.FIREBASE_WEB_API_KEY, // Para Auth REST API
}));