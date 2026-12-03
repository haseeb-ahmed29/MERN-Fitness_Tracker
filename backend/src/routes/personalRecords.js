import { Router } from 'express';
import { validateQuery } from '../middleware/validate.js';
import { recordRoutes } from './recordRoutes.js';
import { workoutSchema, mealSchema, progressSchema } from '../validators/index.js';
import {
  listWorkouts,
  createWorkout,
  updateWorkout,
  deleteWorkout
} from '../controllers/workoutController.js';
import { listMeals, createMeal, updateMeal, deleteMeal } from '../controllers/mealController.js';
import {
  listProgress,
  createProgress,
  updateProgress,
  deleteProgress
} from '../controllers/progressController.js';
import { dashboard } from '../controllers/dashboardController.js';

export function personalRecords() {
  const router = Router();
  router.use(
    '/workouts',
    recordRoutes(
      { list: listWorkouts, create: createWorkout, update: updateWorkout, remove: deleteWorkout },
      workoutSchema
    )
  );
  router.use(
    '/meals',
    recordRoutes(
      { list: listMeals, create: createMeal, update: updateMeal, remove: deleteMeal },
      mealSchema
    )
  );
  router.use(
    '/progress',
    recordRoutes(
      {
        list: listProgress,
        create: createProgress,
        update: updateProgress,
        remove: deleteProgress
      },
      progressSchema
    )
  );
  router.get('/dashboard', validateQuery, dashboard);
  return router;
}
