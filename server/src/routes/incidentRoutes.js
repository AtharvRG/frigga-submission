import { Router } from 'express';
import {
  listIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  addTimelineUpdate,
  deleteIncident
} from '../controllers/incidentController.js';

const router = Router();

router.route('/').get(listIncidents).post(createIncident);
router.route('/:id').get(getIncidentById).patch(updateIncident).delete(deleteIncident);
router.post('/:id/timeline', addTimelineUpdate);

export default router;
