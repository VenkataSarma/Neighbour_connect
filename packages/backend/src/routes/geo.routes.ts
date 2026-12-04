import { Router } from 'express';
import { searchLocations, reverseGeocode } from '../controllers/geo.controller';
import { protect } from '../middleware/auth';

const router = Router();
router.use(protect);

router.get('/search', searchLocations);
router.get('/reverse', reverseGeocode);

export default router;
