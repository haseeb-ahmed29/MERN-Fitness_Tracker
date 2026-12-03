import mongoose from 'mongoose';
import express from 'express';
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

const app = express();

app.use((req, res, next) => {
  getApp()
    .then((corexApp) => corexApp(req, res, next))
    .catch((error) => {
      console.error('Vercel API initialization failed:', error?.message || error);
      if (res.headersSent) return next(error);
      return res.status(500).json({
        message: 'Server configuration or database connection failed.'
      });
    });
});

export default app;
