import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  Award,
  BellRing,
  CheckCircle2,
  Dumbbell,
  Flame,
  Lock,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Utensils
} from 'lucide-react';
import Brand from '../components/Brand';
import { Badge } from '../components/UI';
import { ActivityChart, TrendChart } from '../components/Charts';
import { dateLabel, number } from '../lib/format';
import {
  DEMO_BADGES,
  DEMO_DAILY_GOALS,
  DEMO_FEATURES,
  DEMO_LIFT_TREND,
  DEMO_MEASUREMENTS,
  DEMO_NUTRITION,
  DEMO_STATS,
  DEMO_WEEKLY_ACTIVITY,
  DEMO_WEIGHT_TREND,
  DEMO_WORKOUT_CARDS,
  DEMO_WORKOUT_HISTORY
} from '../lib/demoData';

const FEATURE_ICONS = {
  'fitness-tracking': Dumbbell,
  'progress-monitoring': TrendingUp,
  'smart-assistance': Sparkles,
  'nutrition-habits': Utensils,
  'reminders-motivation': BellRing
};

export default function DemoPage() {
  const [workoutFilter, setWorkoutFilter] = useState('all');
  const [trendMetric, setTrendMetric] = useState('weight');

  const visibleWorkouts =
    workoutFilter === 'all'
      ? DEMO_WORKOUT_CARDS
      : DEMO_WORKOUT_CARDS.filter((item) => item.category === workoutFilter);

  const weeklyProgress = Math.min(100, (DEMO_STATS.weekCount / DEMO_STATS.weeklyGoal) * 100);
  const calorieProgress = Math.min(100, (DEMO_STATS.calories / DEMO_STATS.dailyCalories) * 100);

  return (
    <div className="demo-page">
      <header className="demo-topbar">
        <div className="demo-topbar-inner">
          <div className="demo-topbar-left">
            <Link to="/" className="demo-brand-link" aria-label="COREX FITTRACK home">
              <Brand />
            </Link>
            <span className="demo-access-badge">
              <Lock size={12} aria-hidden="true" />
              <span>DEMO</span>
            </span>
          </div>
          <div className="demo-topbar-actions">
            <Link to="/" className="demo-back-btn">
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Back to Home</span>
            </Link>
            <Link to="/login" className="demo-signin-btn">
              Sign In
            </Link>
          </div>
        </div>
      </header>

      <main className="demo-container">
        <section className="demo-hero" aria-labelledby="demo-hero-title">
          <div className="demo-hero-badge">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>DEMO</span>
          </div>
          <h1 id="demo-hero-title">
            Explore Your <span className="demo-accent-text">Fitness Journey</span>
          </h1>
          <p className="demo-hero-subtitle">
            Discover how COREX FITTRACK helps you build better habits, track your fitness
            progress, and stay motivated.
          </p>
          <div className="demo-readonly-banner" role="note">
            <Lock size={15} aria-hidden="true" />
            <span>
              Read-only exploration mode using static sample data. Editing, logging workouts,
              saving meals, and modifying account settings are disabled.
            </span>
          </div>
        </section>

        <section className="demo-section" aria-labelledby="demo-features-heading">
          <div className="demo-section-head">
            <span className="eyebrow">WHAT COREX FITTRACK DELIVERS</span>
            <h2 id="demo-features-heading">Built for lasting consistency</h2>
            <p className="demo-section-sub">
              Every tool you need to train smarter, nourish better, and stay accountable in one
              focused workspace.
            </p>
          </div>

          <div className="demo-features-grid">
            {DEMO_FEATURES.map((feature) => {
              const Icon = FEATURE_ICONS[feature.id] || Activity;
              return (
                <article key={feature.id} className="demo-glass-card demo-feature-card">
                  <div className="demo-feature-head">
                    <span className="demo-icon-box" aria-hidden="true">
                      <Icon size={20} />
                    </span>
                    <span className="demo-feature-code">{feature.code}</span>
                  </div>
                  <h3>{feature.title}</h3>
                  <p className="demo-feature-summary">{feature.summary}</p>
                  <ul className="demo-feature-list">
                    {feature.bullets.map((bullet) => (
                      <li key={bullet}>
                        <CheckCircle2 size={15} aria-hidden="true" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </section>

        <section className="demo-section" aria-labelledby="demo-preview-heading">
          <div className="demo-preview-header">
            <div>
              <div className="demo-data-pill">
                <Activity size={13} aria-hidden="true" />
                <span>DEMO DATA · READ-ONLY PREVIEW</span>
              </div>
              <h2 id="demo-preview-heading">Interactive Dashboard Preview</h2>
              <p className="demo-section-sub">
                Browse sample charts, workouts, nutrition logs, and milestones. All write actions
                are locked in Demo Mode.
              </p>
            </div>
            <div className="demo-locked-actions" aria-label="Locked actions in demo mode">
              <button type="button" className="demo-locked-btn" disabled aria-disabled="true">
                <Lock size={14} aria-hidden="true" />
                <span>+ Log workout (Demo only)</span>
              </button>
              <button type="button" className="demo-locked-btn" disabled aria-disabled="true">
                <Lock size={14} aria-hidden="true" />
                <span>+ Log meal (Demo only)</span>
              </button>
            </div>
          </div>

          <div className="demo-dashboard-frame">
            <div className="demo-frame-bar">
              <span className="demo-frame-title">COREX FITTRACK · SAMPLE WORKSPACE</span>
              <span className="demo-data-tag">DEMO DATA</span>
            </div>

            <section className="stat-grid" aria-label="Sample fitness progress statistics">
              <article className="stat-card demo-stat-card">
                <span>Workouts this week</span>
                <div className="stat-value">
                  {DEMO_STATS.weekCount}
                  <small>/ {DEMO_STATS.weeklyGoal}</small>
                </div>
                <div className="meter">
                  <span style={{ width: weeklyProgress + '%' }} />
                </div>
                <small>DEMO DATA · 1 session left to hit weekly target</small>
              </article>

              <article className="stat-card demo-stat-card">
                <span>Active time</span>
                <div className="stat-value">
                  {number(DEMO_STATS.weekDuration)}
                  <small>min</small>
                </div>
                <span className="stat-foot">DEMO DATA · Completed sessions this week</span>
              </article>

              <article className="stat-card demo-stat-card">
                <span>Calories today</span>
                <div className="stat-value">
                  {number(DEMO_STATS.calories)}
                  <small>kcal</small>
                </div>
                <div className="meter">
                  <span style={{ width: calorieProgress + '%' }} />
                </div>
                <small>DEMO DATA · Target: {number(DEMO_STATS.dailyCalories)} kcal</small>
              </article>

              <article className="stat-card demo-stat-card">
                <span>Body weight</span>
                <div className="stat-value">
                  {number(DEMO_STATS.latestWeight)}
                  <small>kg</small>
                </div>
                <Badge tone={DEMO_STATS.weightStatus.tone}>{DEMO_STATS.weightStatus.label}</Badge>
              </article>
            </section>

            <div className="dashboard-columns">
              <section className="card demo-glass-card">
                <div className="card-head">
                  <div>
                    <span className="eyebrow">DEMO DATA · WEEKLY ACTIVITY</span>
                    <h3>Weekly workout activity chart</h3>
                  </div>
                  <span className="demo-data-tag">DEMO DATA</span>
                </div>
                <ActivityChart data={DEMO_WEEKLY_ACTIVITY} />
                <div className="card-bottom">
                  <strong>{DEMO_STATS.weekCount} sample sessions completed</strong>
                  <span className="muted">7-day consistency snapshot</span>
                </div>
              </section>

              <section className="card demo-glass-card">
                <div className="card-head">
                  <div>
                    <span className="eyebrow">DEMO DATA · DAILY TARGETS</span>
                    <h3>Sample daily fitness goals</h3>
                  </div>
                  <Target size={18} className="demo-orange-icon" aria-hidden="true" />
                </div>
                <div className="demo-goals-list">
                  {DEMO_DAILY_GOALS.map((goal) => (
                    <div key={goal.id} className="demo-goal-item">
                      <div className="demo-goal-top">
                        <span>{goal.label}</span>
                        <strong>{goal.status}</strong>
                      </div>
                      <div className="meter">
                        <span style={{ width: goal.progress + '%' }} />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <div className="dashboard-columns">
              <section className="card demo-glass-card">
                <div className="card-head">
                  <div>
                    <span className="eyebrow">DEMO DATA · PROGRESS OVERVIEW</span>
                    <h3>Sample progress overview</h3>
                  </div>
                  <div className="demo-tab-group" role="tablist" aria-label="Sample metric view">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={trendMetric === 'weight'}
                      className={'demo-tab' + (trendMetric === 'weight' ? ' is-active' : '')}
                      onClick={() => setTrendMetric('weight')}
                    >
                      Weight (kg)
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={trendMetric === 'lift'}
                      className={'demo-tab' + (trendMetric === 'lift' ? ' is-active' : '')}
                      onClick={() => setTrendMetric('lift')}
                    >
                      Bench PR (kg)
                    </button>
                  </div>
                </div>
                <TrendChart
                  data={trendMetric === 'weight' ? DEMO_WEIGHT_TREND : DEMO_LIFT_TREND}
                  label={trendMetric === 'weight' ? 'Weight (kg)' : 'Bench Press (kg)'}
                  target={trendMetric === 'weight' ? 72 : 80}
                  height={220}
                />
                <div className="demo-measurements-grid">
                  {DEMO_MEASUREMENTS.map((m) => (
                    <div key={m.label} className="demo-measure-tile">
                      <span>{m.label}</span>
                      <strong>{m.value}</strong>
                      <small>{m.delta}</small>
                    </div>
                  ))}
                </div>
              </section>

              <section className="card demo-glass-card">
                <div className="card-head">
                  <div>
                    <span className="eyebrow">DEMO DATA · FUEL YOUR DAY</span>
                    <h3>Sample nutrition tracking</h3>
                  </div>
                  <span className="demo-data-tag">DEMO DATA</span>
                </div>
                <div className="nutrition-total">
                  <strong>{number(DEMO_NUTRITION.calories)}</strong>
                  <span>/ {number(DEMO_NUTRITION.targetCalories)} kcal</span>
                </div>
                <div className="macro-row">
                  {DEMO_NUTRITION.macros.map((macro, index) => (
                    <div key={macro.key}>
                      <span className={'macro-line macro-' + index} />
                      <strong>
                        {number(macro.value)}
                        <small> g</small>
                      </strong>
                      <span>
                        {macro.label} / {macro.target}g
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mini-meals">
                  {DEMO_NUTRITION.meals.map((meal) => (
                    <div key={meal.id}>
                      <span>
                        <strong>{meal.mealType}</strong> · {meal.name}
                      </span>
                      <strong>{number(meal.calories)} kcal</strong>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <section className="card demo-glass-card">
              <div className="card-head demo-wrap-head">
                <div>
                  <span className="eyebrow">DEMO DATA · BROWSE SAMPLE SESSIONS</span>
                  <h3>Sample workout cards</h3>
                </div>
                <div className="demo-tab-group" role="tablist" aria-label="Filter sample workouts">
                  {['all', 'strength', 'cardio', 'mobility'].map((category) => (
                    <button
                      key={category}
                      type="button"
                      role="tab"
                      aria-selected={workoutFilter === category}
                      className={'demo-tab capitalize' + (workoutFilter === category ? ' is-active' : '')}
                      onClick={() => setWorkoutFilter(category)}
                    >
                      {category}
                    </button>
                  ))}
                </div>
              </div>
              <div className="demo-workouts-grid">
                {visibleWorkouts.map((workout) => (
                  <article key={workout.id} className="demo-workout-card">
                    <div className="demo-workout-top">
                      <div>
                        <span className="demo-workout-cat capitalize">{workout.category}</span>
                        <h4>{workout.title}</h4>
                      </div>
                      <Badge tone={workout.status === 'completed' ? 'success' : 'warning'}>
                        {workout.status}
                      </Badge>
                    </div>
                    <div className="demo-workout-meta">
                      <span>
                        <Flame size={13} aria-hidden="true" /> {workout.duration} min
                      </span>
                      <span>{dateLabel(workout.date)}</span>
                    </div>
                    <ul className="demo-exercise-list">
                      {workout.exercises.map((ex) => (
                        <li key={ex.name}>
                          <span>{ex.name}</span>
                          <small>
                            {ex.sets}×{ex.reps} · {ex.weight}
                          </small>
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </section>

            <section className="card demo-glass-card">
              <div className="card-head">
                <div>
                  <span className="eyebrow">DEMO DATA · MILESTONES</span>
                  <h3>Sample achievement badges</h3>
                </div>
                <span className="demo-data-tag">DEMO DATA</span>
              </div>
              <div className="demo-badges-grid">
                {DEMO_BADGES.map((badge) => (
                  <article key={badge.id} className="demo-badge-card">
                    <span className="demo-badge-icon" aria-hidden="true">
                      <Award size={20} />
                    </span>
                    <div>
                      <span className="demo-badge-tier">{badge.tier} Milestone</span>
                      <h4>{badge.title}</h4>
                      <p>{badge.detail}</p>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className="card demo-glass-card">
              <div className="card-head">
                <div>
                  <span className="eyebrow">DEMO DATA · RECENT LOGS</span>
                  <h3>Sample workout history</h3>
                </div>
                <span className="demo-data-tag">DEMO DATA · READ-ONLY</span>
              </div>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Workout</th>
                      <th>Date</th>
                      <th>Duration</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DEMO_WORKOUT_HISTORY.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.title}</strong>
                          <small className="table-sub capitalize">{item.category}</small>
                        </td>
                        <td>{dateLabel(item.date)}</td>
                        <td>{item.duration} min</td>
                        <td>
                          <Badge tone={item.status === 'completed' ? 'success' : 'warning'}>
                            {item.status === 'completed' ? 'Completed' : 'Planned'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </section>

        <section className="demo-cta-section" aria-labelledby="demo-cta-title">
          <div className="demo-cta-glow" aria-hidden="true" />
          <span className="eyebrow">START YOUR REAL TRACKER</span>
          <h2 id="demo-cta-title">READY TO START YOUR FITNESS JOURNEY?</h2>
          <p>
            Create better habits. Track your progress. Become stronger with COREX FITTRACK.
          </p>
          <div className="demo-cta-actions">
            <Link to="/register" className="demo-cta-primary">
              Request access
            </Link>
            <Link to="/login" className="demo-cta-secondary">
              Sign In
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
