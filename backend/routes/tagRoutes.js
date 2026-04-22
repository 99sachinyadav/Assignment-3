import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  createTag,
  getTags,
  updateTag,
  deleteTag,
} from '../controller/taxonomyController.js';
import { validateTaxonomyName } from '../validator/taxonomyValidator.js';

const router = express.Router();

router.use(protect);

router.get('/getTags', getTags);
router.post('/createTag', validateTaxonomyName, createTag);
router.put('/updateTag/:id', validateTaxonomyName, updateTag);
router.delete('/deleteTag/:id', deleteTag);

export default router;
