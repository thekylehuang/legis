import compression from 'compression';
import cors from 'cors';
import express, { Request, Response } from 'express';
import { Server } from 'http';
import morgan from 'morgan';
import path from 'path';
import { openAiRouter } from './ai/open-ai-router';
import { avatarRouter } from './avatar/avatar-router';
import { booksRouter } from './books/books-router';
import { appConfig } from './config';
import { devicesRouter } from './devices/devices-router';
import { db } from './knex';
import { kopluginRouter } from './koplugin/koplugin-router';
import { kosyncRouter } from './kosync/kosync-router';
import { openLibraryRouter } from './open-library/open-library-router';
import { statsRouter } from './stats/stats-router';
import { uploadRouter } from './upload/upload-router';

async function setupServer() {
  const app = express();
  app.use(compression());
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));
  app.use(morgan('tiny'));

  app.use(cors({ origin: '*' }));

  app.use('/', kosyncRouter);
  app.use('/api/plugin', kopluginRouter);
  app.use('/api/devices', devicesRouter);
  app.use('/api/books', booksRouter);
  app.use('/api/avatar', avatarRouter);
  app.use('/api/stats', statsRouter);
  app.use('/api/upload', uploadRouter);
  app.use('/api/open-library', openLibraryRouter);
  app.use('/api/ai', openAiRouter);

  // Built files carry a hash of their contents in their names, so they can be kept forever.
  app.use(
    '/_app/immutable',
    express.static(path.join(appConfig.webBuildPath, '_app/immutable'), {
      immutable: true,
      maxAge: '1y',
    })
  );
  app.use(express.static(appConfig.webBuildPath));
  app.get(/.*/, (_req: Request, res: Response) => {
    res.sendFile(path.join(appConfig.webBuildPath, 'index.html'));
  });

  const server = app.listen(appConfig.port, appConfig.hostname, () => {
    console.info(`Legis back-end is running on http://${appConfig.hostname}:${appConfig.port}`);
  });

  return server;
}

function stopServer(signal: NodeJS.Signals, server: Server) {
  console.log(`Received ${signal.toString()}. Gracefully shutting down...`);
  server.close(() => {
    console.log('Server closed.');
    process.exit(0);
  });
}

async function main() {
  console.log('Running database migrations');
  await db.migrate.latest({ directory: path.join(__dirname, 'db', 'migrations') });
  console.log('Database migrated successfully');

  setupServer().then((server) => {
    process.on('SIGINT', (signal) => stopServer(signal, server));
    process.on('SIGTERM', (signal) => stopServer(signal, server));
  });
}

main();
