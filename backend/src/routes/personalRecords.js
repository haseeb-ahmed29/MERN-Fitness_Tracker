import { Router } from 'express';
import { validateQuery } from '../middleware/validate.js';
import { recordRoutes } from './recordRoutes.js';
import { workoutSchema, mealSchema, progressSchema } from '../validators/index.js';
import { workoutHandlers } from '../controllers/workoutController.js';
import { listMeals, createMeal, updateMeal, deleteMeal } from '../controllers/mealController.js';
import {
  listProgress,
  createProgress,
  updateProgress,
  deleteProgress
} from '../controllers/progressController.js';
import { dashboard } from '../controllers/dashboardController.js';

export function personalRecords(deps = {}) {
  const router = Router();
  const workouts = workoutHandlers(deps);
  router.use(
    '/workouts',
    recordRoutes(
      {
        list: workouts.listWorkouts,
        create: workouts.createWorkout,
        update: workouts.updateWorkout,
        remove: workouts.deleteWorkout
      },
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
