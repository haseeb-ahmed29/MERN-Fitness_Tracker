import { useState } from 'react';
import { Link } from 'react-router-dom';
import NameSelect from '../components/forms/NameSelect';
import { api } from '../lib/api';
import { Button, Field, Select, Check, ErrorMessage } from '../components/UI';

export default function DietGuide() {
  const [form, setForm] = useState({
    weightKg: '',
    feet: '',
    inches: '0',
    age: '',
    goal: 'Maintain weight',
    activity: 'Lightly active',
    preference: 'Mixed diet',
    allergies: '',
    eligible: false,
    consent: false
  });
  const [result, setResult] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setError('');
    setResult(null);
  };
  async function submit(event) {
    event.preventDefault();
    const weight = Number(form.weightKg);
    if (!Number.isFinite(weight) || weight < 25 || weight > 400) {
      setError('Enter a weight between 25 and 400 kg.');
      return;
    }
    const height = (Number(form.feet) * 12 + Number(form.inches)) * 2.54;
    if (height < 100 || height > 250) {
      setError('Select a height between 3 ft 4 in and 8 ft 2 in.');
      return;
    }
    const age = Number(form.age);
    if (!Number.isInteger(age) || age < 18 || age > 100) {
      setError('Select an age between 18 and 100 years.');
      return;
    }
    setBusy(true);
    setError('');
    setResult(null);
    try {
      setResult(
        await api('/diet-guide', {
          method: 'POST',
          body: {
            ...form,
            weightKg: weight,
            heightCm: Math.round(height * 100) / 100,
            age
          }
        })
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="form-stack">
      <header>
        <h1>AI diet guide</h1>
        <p className="muted">
          Meal ideas suited to your current weight, activity and fitness goal.
        </p>
      </header>
      <form className="card form-stack" onSubmit={submit}>
        <div className="form-grid three">
          <NameSelect
            label="Current weight (kg)"
            choices={Array.from({ length: 376 }, (_, i) => String(i + 25))}
            value={form.weightKg}
            onChange={(value) => set('weightKg', value)}
            maxLength={6}
          />
          {[
            ['feet', 'Height (feet)', 3, 8],
            ['inches', 'Additional inches', 0, 11],
            ['age', 'Age (years)', 18, 100]
          ].map(([key, label, min, max]) => (
            <Select
              key={key}
              label={label}
              required
              value={form[key]}
              onChange={(e) => set(key, e.target.value)}
            >
              <option value="" disabled>
                Choose
              </option>
              {Array.from({ length: max - min + 1 }, (_, i) => (
                <option key={i}>{i + min}</option>
              ))}
            </Select>
          ))}
          {[
            ['goal', 'Goal', ['Maintain weight', 'Build muscle', 'Manage weight']],
            [
              'activity',
              'Activity',
              ['Mostly seated', 'Lightly active', 'Regular exercise', 'Very active']
            ],
            ['preference', 'Food preference', ['Mixed diet', 'Vegetarian', 'Vegan']]
          ].map(([key, label, values]) => (
            <Select
              key={key}
              label={label}
              value={form[key]}
              onChange={(e) => set(key, e.target.value)}
            >
              {values.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </Select>
          ))}
        </div>
        <Field
          label="Food allergies or foods to avoid"
          maxLength={300}
          value={form.allergies}
          onChange={(e) => set('allergies', e.target.value)}
        />
        <p className="small muted">
          General guidance for adults. For pregnancy, breastfeeding, an eating disorder or a
          condition requiring a medical diet, ask a qualified clinician or dietitian for an
          individual plan.
        </p>
        <Check required checked={form.eligible} onChange={(e) => set('eligible', e.target.checked)}>
          I am 18 or older and the medical situations above do not apply to me.
        </Check>
        <Check required checked={form.consent} onChange={(e) => set('consent', e.target.checked)}>
          Use these form details to create my AI nutrition starting guide.
        </Check>
        <ErrorMessage message={error} />
        <Button type="submit" busy={busy}>
          Generate my guide
        </Button>
      </form>
      {result && (
        <section className="card form-stack" aria-live="polite">
          <h2>Your AI-generated guide</h2>
          <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.8 }}>{result.guide}</div>
          <p className="small muted">
            Review ingredients and portions for your needs. This guide may contain errors.
          </p>
          <Link to="/meals?new=1">Log a meal</Link>
        </section>
      )}
    </div>
  );
}
