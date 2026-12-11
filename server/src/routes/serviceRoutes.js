import { Router } from 'express';
import {
  listServices,
  getServiceById,
  createService,
  updateService,
  deleteService
} from '../controllers/serviceController.js';

const router = Router();

router.route('/').get(listServices).post(createService);
router.route('/:id').get(getServiceById).patch(updateService).delete(deleteService);

export default router;
