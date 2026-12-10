const { Router } = require('express');
const createReelsService = require('./reels.service');
const createReelsMediaService = require('./reelsMedia.service');
const createReelsController = require('./reels.controller');
const createAuthService = require('../auth/auth.service');
const { readToken } = require('../../shared/utils/session');

function createReelsRoutes(pool, config) {
  const router = Router();
  const service = createReelsService(pool);
  const mediaService = createReelsMediaService(pool, config);
  const controller = createReelsController(service, mediaService);
  const authService = createAuthService(pool, config);

  // Optional auth middleware: attaches req.auth if signed in, otherwise allows guest cold-start
  router.use(async (req, res, next) => {
    try {
      const token = readToken(req, config);
      if (token) {
        const auth = await authService.authenticate(token);
        if (auth) req.auth = auth;
      }
    } catch {
      // Proceed as guest
    }
    next();
  });

  // Local Video Lifecycle Pipeline Endpoints
  router.post('/media/upload-session', controller.createUploadSession);
  router.put('/media/upload/:assetId', controller.handleDirectUpload);
  router.post('/media/webhook', controller.handleWebhook);
  router.get('/media/assets/:assetId', controller.getAssetStatus);
  router.get('/media/hls/:assetId/:file', controller.serveHlsFile);
  router.get('/media/hls/:assetId/:quality/:file', controller.serveHlsFile);
  router.get('/media/stream/:assetId', controller.streamRawWithRange);

  // Feed & Batched Telemetry Endpoints
  router.get('/feed', controller.getFeed);
  router.post('/interactions/batch', controller.recordInteractionsBatch);
  router.post('/', controller.createReel);
  router.post('/:id/interact', controller.recordInteraction);
  router.post('/:id/build-plan', controller.buildTripPlan);

  return router;
}

module.exports = createReelsRoutes;
