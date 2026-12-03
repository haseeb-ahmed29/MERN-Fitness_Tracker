export const DEMO_FEATURES = [
  {
    id: 'fitness-tracking',
    code: 'A',
    title: 'Fitness Tracking',
    summary: 'Log every session cleanly and keep your training momentum visible.',
    bullets: [
      'Track daily workouts.',
      'Record exercise names, sets, reps, and workout duration.',
      'Monitor workout consistency.',
      'View workout history.'
    ]
  },
  {
    id: 'progress-monitoring',
    code: 'B',
    title: 'Progress Monitoring',
    summary: 'See how consistent habits compound into measurable results.',
    bullets: [
      'Monitor fitness progress.',
      'Track body measurements and weight changes.',
      'View progress charts and visual statistics.',
      'Understand their fitness journey over time.'
    ]
  },
  {
    id: 'smart-assistance',
    code: 'C',
    title: 'Smart Fitness Assistance',
    summary: 'Guidance that matches your training split and keeps routines fresh.',
    bullets: [
      'Discover exercises.',
      'Understand different muscle groups.',
      'Explore workout recommendations.',
      'Build a consistent fitness routine.'
    ]
  },
  {
    id: 'nutrition-habits',
    code: 'D',
    title: 'Nutrition & Healthy Habits',
    summary: 'Fuel recovery and build sustainable eating habits without friction.',
    bullets: [
      'Track daily meals.',
      'Monitor calories and nutrition.',
      'Build healthier eating habits.',
      'Stay consistent with fitness goals.'
    ]
  },
  {
    id: 'reminders-motivation',
    code: 'E',
    title: 'Reminders & Motivation',
    summary: 'Stay anchored to your daily routine with gentle, timely nudges.',
    bullets: [
      'Set workout reminders.',
      'Stay consistent with daily fitness goals.',
      'Receive motivational notifications.',
      'Maintain a healthy routine.'
    ]
  }
];

export const DEMO_STATS = {
  weekCount: 4,
  weeklyGoal: 5,
  weekDuration: 185,
  calories: 1840,
  dailyCalories: 2200,
  latestWeight: 74.2,
  weightStatus: { label: 'On track', tone: 'success' }
};

export const DEMO_WEEKLY_ACTIVITY = [
  { date: '2026-11-26', count: 1 },
  { date: '2026-11-27', count: 0 },
  { date: '2026-11-28', count: 1 },
  { date: '2026-11-29', count: 1 },
  { date: '2026-11-30', count: 0 },
  { date: '2026-12-01', count: 1 },
  { date: '2026-12-02', count: 0 }
];

export const DEMO_WEIGHT_TREND = [
  { date: '2026-11-04', value: 76.4 },
  { date: '2026-11-08', value: 76.0 },
  { date: '2026-11-12', value: 75.7 },
  { date: '2026-11-16', value: 75.3 },
  { date: '2026-11-20', value: 74.9 },
  { date: '2026-11-24', value: 74.7 },
  { date: '2026-11-28', value: 74.4 },
  { date: '2026-12-01', value: 74.2 }
];

export const DEMO_LIFT_TREND = [
  { date: '2026-11-04', value: 65 },
  { date: '2026-11-08', value: 67.5 },
  { date: '2026-11-12', value: 67.5 },
  { date: '2026-11-16', value: 70 },
  { date: '2026-11-20', value: 72.5 },
  { date: '2026-11-24', value: 72.5 },
  { date: '2026-11-28', value: 75 },
  { date: '2026-12-01', value: 77.5 }
];

export const DEMO_MEASUREMENTS = [
  { label: 'Body weight', value: '74.2 kg', delta: '-2.2 kg / 30d' },
  { label: 'Waist', value: '79.0 cm', delta: '-1.5 cm / 30d' },
  { label: 'Chest', value: '102.5 cm', delta: '+1.0 cm / 30d' },
  { label: '5K Run Time', value: '24.5 min', delta: '-1.8 min PR' }
];

export const DEMO_WORKOUT_CARDS = [
  {
    id: 'demo-w1',
    title: 'Upper Body Strength',
    category: 'strength',
    duration: 50,
    status: 'completed',
    date: '2026-12-01',
    exercises: [
      { name: 'Barbell Bench Press', sets: 4, reps: 8, weight: '77.5 kg' },
      { name: 'Incline Dumbbell Row', sets: 3, reps: 10, weight: '26 kg' },
      { name: 'Overhead Shoulder Press', sets: 3, reps: 10, weight: '42.5 kg' }
    ]
  },
  {
    id: 'demo-w2',
    title: 'HIIT Cardio Conditioning',
    category: 'cardio',
    duration: 35,
    status: 'completed',
    date: '2026-11-29',
    exercises: [
      { name: 'Battle Rope Intervals', sets: 6, reps: 30, weight: 'Bodyweight' },
      { name: 'Assault Bike Sprint', sets: 8, reps: 20, weight: 'High resistance' },
      { name: 'Kettlebell Swings', sets: 4, reps: 15, weight: '20 kg' }
    ]
  },
  {
    id: 'demo-w3',
    title: 'Lower Body Power',
    category: 'strength',
    duration: 55,
    status: 'completed',
    date: '2026-11-28',
    exercises: [
      { name: 'Back Squat', sets: 4, reps: 6, weight: '105 kg' },
      { name: 'Romanian Deadlift', sets: 3, reps: 10, weight: '85 kg' },
      { name: 'Walking Lunges', sets: 3, reps: 12, weight: '20 kg' }
    ]
  },
  {
    id: 'demo-w4',
    title: 'Core & Mobility Flow',
    category: 'mobility',
    duration: 25,
    status: 'planned',
    date: '2026-12-02',
    exercises: [
      { name: 'Thoracic Spine Opener', sets: 3, reps: 10, weight: 'Bodyweight' },
      { name: 'Dead Bug Hold', sets: 3, reps: 12, weight: 'Bodyweight' },
      { name: 'Hip Flexor Stretch', sets: 2, reps: 45, weight: 'Seconds' }
    ]
  }
];

export const DEMO_NUTRITION = {
  calories: 1840,
  targetCalories: 2200,
  macros: [
    { key: 'protein', label: 'Protein', value: 142, target: 155 },
    { key: 'carbs', label: 'Carbs', value: 188, target: 230 },
    { key: 'fat', label: 'Fat', value: 56, target: 70 }
  ],
  meals: [
    { id: 'm1', mealType: 'Breakfast', name: 'Protein Oats & Berries', calories: 460 },
    { id: 'm2', mealType: 'Lunch', name: 'Grilled Chicken Rice Bowl', calories: 740 },
    { id: 'm3', mealType: 'Snack', name: 'Greek Yogurt & Almonds', calories: 310 },
    { id: 'm4', mealType: 'Dinner', name: 'Baked Salmon & Greens', calories: 330 }
  ]
};

export const DEMO_DAILY_GOALS = [
  { id: 'g1', label: 'Complete 45+ min training session', progress: 100, status: 'Done' },
  { id: 'g2', label: 'Reach 155g daily protein target', progress: 92, status: '142 / 155 g' },
  { id: 'g3', label: 'Stay within 2,200 kcal fuel goal', progress: 84, status: '1,840 kcal' },
  { id: 'g4', label: 'Hit 8,500+ active daily steps', progress: 78, status: '6,630 steps' }
];

export const DEMO_BADGES = [
  { id: 'b1', title: '7-Day Streak', detail: 'Consistent daily habit check-ins', tier: 'Gold' },
  { id: 'b2', title: 'PR Crusher', detail: 'New 77.5 kg Bench Press record', tier: 'Orange' },
  { id: 'b3', title: 'Macro Master', detail: '5 consecutive balanced fuel days', tier: 'Emerald' },
  { id: 'b4', title: 'Early Riser', detail: '3 morning sessions before 8:00 AM', tier: 'Silver' }
];

export const DEMO_WORKOUT_HISTORY = [
  { id: 'h1', title: 'Upper Body Strength', category: 'strength', date: '2026-12-01', duration: 50, status: 'completed' },
  { id: 'h2', title: 'HIIT Cardio Conditioning', category: 'cardio', date: '2026-11-29', duration: 35, status: 'completed' },
  { id: 'h3', title: 'Lower Body Power', category: 'strength', date: '2026-11-28', duration: 55, status: 'completed' },
  { id: 'h4', title: 'Recovery & Mobility', category: 'mobility', date: '2026-11-26', duration: 45, status: 'completed' },
  { id: 'h5', title: 'Core & Mobility Flow', category: 'mobility', date: '2026-12-02', duration: 25, status: 'planned' }
];
