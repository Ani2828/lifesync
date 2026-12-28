import { useState, type FormEvent } from 'react'
import { Check, Footprints, Minus, Pencil, Plus, Smartphone } from 'lucide-react'
import ProgressRing from './ProgressRing'
import type { AndroidSensorStatus } from '../../hooks/useStepsTracker'

export default function StepsCard({
  steps,
  goal,
  sensorStatus,
  onAdd,
  onSet,
  onSetGoal,
}: {
  steps: number
  goal: number
  sensorStatus: AndroidSensorStatus
  onAdd: (delta: number) => void
  onSet: (value: number) => void
  onSetGoal: (value: number) => void
}) {
  const [editing, setEditing] = useState(false)
  const [draftSteps, setDraftSteps] = useState(String(steps))
  const [editingGoal, setEditingGoal] = useState(false)
  const [draftGoal, setDraftGoal] = useState(String(goal))

  const percent = goal > 0 ? Math.min(100, Math.round((steps / goal) * 100)) : 0
  const remaining = Math.max(0, goal - steps)
  const approxKm = ((steps * 0.00076) || 0).toFixed(1)

  const openEdit = () => {
    setDraftSteps(String(steps))
    setEditingGoal(false)
    setEditing(v => !v)
  }

  const openGoalEdit = () => {
    setDraftGoal(String(goal))
    setEditing(false)
    setEditingGoal(v => !v)
  }

  const submitSteps = (e: FormEvent) => {
    e.preventDefault()
    const num = Number(draftSteps)
    if (Number.isFinite(num) && num >= 0) {
      onSet(num)
    }
    setEditing(false)
  }

  const submitGoal = (e: FormEvent) => {
    e.preventDefault()
    const num = Number(draftGoal)
    if (Number.isFinite(num) && num >= 500) {
      onSetGoal(num)
    }
    setEditingGoal(false)
  }

  return (
    <article className="panel health-card steps-card">
      <div className="health-card-head steps-card-head">
        <span className="health-icon steps-icon">
          <Footprints size={18} />
        </span>
        <span className="section-kicker">STEPS</span>
        <div className="steps-head-actions">
          {sensorStatus === 'on' && (
            <a className="steps-sensor-pill is-on" href="lifesync://steps" title="Sync phone step sensor">
              <Smartphone size={12} />
              <span>Sync</span>
            </a>
          )}
          {sensorStatus === 'off' && (
            <a className="steps-sensor-pill" href="lifesync://steps" title="Enable phone step sensor">
              <Smartphone size={12} />
              <span>Auto</span>
            </a>
          )}
          <button
            type="button"
            className="steps-icon-btn"
            onClick={openEdit}
            aria-label="Edit today's steps"
            title="Set exact steps"
          >
            <Pencil size={13} />
          </button>
        </div>
      </div>

      <h2>Steps</h2>

      <div className="movement-value steps-value">
        <strong className="tabular">{steps.toLocaleString('en-IN')}</strong>
        <span>
          {approxKm} km
          <br />
          today
        </span>
        <ProgressRing
          percent={percent}
          size={54}
          stroke={6}
          from="#38bdf8"
          to="#6ee7b7"
          label={`Step goal ${percent}%`}
        >
          <span className="steps-ring-label tabular">{percent}%</span>
        </ProgressRing>
      </div>

      <div className="health-progress-track steps-track">
        <span style={{ width: `${percent}%` }} />
      </div>

      {editing ? (
        <form className="steps-inline-form" onSubmit={submitSteps}>
          <input
            type="number"
            min="0"
            max="250000"
            step="10"
            value={draftSteps}
            onChange={e => setDraftSteps(e.target.value)}
            aria-label="Today's step count"
            autoFocus
          />
          <button type="submit" className="health-primary" aria-label="Save steps">
            <Check size={14} /> Save
          </button>
        </form>
      ) : editingGoal ? (
        <form className="steps-inline-form" onSubmit={submitGoal}>
          <input
            type="number"
            min="500"
            max="100000"
            step="500"
            value={draftGoal}
            onChange={e => setDraftGoal(e.target.value)}
            aria-label="Daily step goal"
            autoFocus
          />
          <button type="submit" className="health-primary" aria-label="Save step goal">
            <Check size={14} /> Goal
          </button>
        </form>
      ) : (
        <>
          <div className="steps-meta-row">
            <button type="button" className="steps-goal-btn" onClick={openGoalEdit} title="Edit daily step goal">
              Goal: {goal.toLocaleString('en-IN')}
            </button>
            <small className="health-footnote">
              {remaining === 0 ? 'Goal reached' : `${remaining.toLocaleString('en-IN')} left`}
            </small>
          </div>

          <div className="health-action-row steps-action-row">
            <button
              type="button"
              className="health-secondary"
              onClick={() => onAdd(-500)}
              disabled={steps === 0}
              aria-label="Subtract 500 steps"
            >
              <Minus size={13} /> 500
            </button>
            <div className="steps-plus-group">
              <button
                type="button"
                className="health-secondary"
                onClick={() => onAdd(500)}
                aria-label="Add 500 steps"
              >
                <Plus size={13} /> 500
              </button>
              <button
                type="button"
                className="health-primary"
                onClick={() => onAdd(1000)}
                aria-label="Add 1,000 steps"
              >
                <Plus size={13} /> 1k
              </button>
            </div>
          </div>
        </>
      )}

      {sensorStatus === 'unavailable' && (
        <small className="health-footnote steps-sensor-note">No step sensor on this device</small>
      )}
    </article>
  )
}
