import { Router } from 'express';
import {
  listReadings,
  createReading,
  updateReading,
  deleteReading,
} from '../controllers/readingController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth); // every readings route needs a logged-in user

router.get('/', listReadings);
router.post('/', createReading);
router.put('/:id', updateReading);
router.delete('/:id', deleteReading);

export default router;