import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  createCategory,
  getCategories,
  updateCategory,
  deleteCategory,
} from '../controller/taxonomyController.js';
import { validateTaxonomyName } from '../validator/taxonomyValidator.js';

const router = express.Router();

router.use(protect);

router.get('/getCategories', getCategories);
router.post('/createCategory', validateTaxonomyName, createCategory);
router.put('/updateCategory/:id', validateTaxonomyName, updateCategory);
router.delete('/deleteCategory/:id', deleteCategory);

export default router;
