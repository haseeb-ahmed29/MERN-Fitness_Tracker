import mongoose from 'mongoose';
import { getConfig } from './config/env.js';
import { connectDatabase } from './config/database.js';
import { ensureAdministrator } from './services/accountAccess.js';
import { createApp } from './app.js';

let readyPromise = null;

async function getApp() {
  if (!readyPromise) {
    readyPromise = (async () => {
      const config = getConfig();
      await connectDatabase(config.mongoUri);
      const { app } = createApp(config);
      await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
      await ensureAdministrator();
      return app;
    })().catch((error) => {
      readyPromise = null;
      throw error;
    });
  }
  return readyPromise;
}

export default async function handler(req, res) {
  try {
    const app = await getApp();
    return app(req, res);
  } catch (error) {
    console.error('Vercel API initialization failed:', error?.message || error);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        message: 'Server configuration or database connection failed.'
      })
    );
  }
}
