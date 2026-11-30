import { useEffect, useRef } from 'react'
import { ArrowUpRight, Check, CircleCheck, Layers, ShieldCheck, X } from 'lucide-react'
import type { PortfolioProject } from '../data/siteData'

interface CaseStudyModalProps {
  /** Currently selected project deployment, or `null` when closed */
  project: PortfolioProject | null
  /** Callback to close the modal */
  onClose: () => void
  /** Callback to pre-fill the inquiry form with this project's context and scroll to #contact */
  onStartSimilarProject: (project: PortfolioProject) => void
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * CaseStudyModal (`src/components/CaseStudyModal.tsx`)
 * ----------------------------------------------------------------------------
 * Displays an in-depth engineering case study when a user selects any project
 * card in the "Selected Deployments" (#work) section.
 *
 * Accessibility & UX features:
 * - Closes automatically when pressing the `Escape` key.
 * - Moves focus into the modal on open, traps Tab/Shift+Tab inside, and
 *   restores focus to the triggering element on close.
 * - Locks background page scrolling while open.
 * - Closes when clicking the dimmed backdrop overlay.
 * - Provides a direct "Deploy a Similar System" handoff to the inquiry form.
 */
export default function CaseStudyModal({
  project,
  onClose,
  onStartSimilarProject,
}: CaseStudyModalProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  // Manage Escape close, keyboard focus trap, focus restoration, and body scroll lock
  useEffect(() => {
    if (!project) return

    const previouslyFocused = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    // Move focus into the dialog immediately so keyboard & screen reader users enter it
    window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus()
    })

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }

      if (event.key === 'Tab' && panelRef.current) {
        const focusable = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        )
        if (focusable.length === 0) return

        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        const active = document.activeElement as HTMLElement | null

        if (event.shiftKey) {
          if (!active || active === first || !panelRef.current.contains(active)) {
            event.preventDefault()
            last.focus()
          }
        } else if (!active || active === last || !panelRef.current.contains(active)) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
      if (previouslyFocused && document.contains(previouslyFocused)) {
        previouslyFocused.focus()
      }
    }
  }, [project, onClose])

  if (!project) return null

  const { caseStudy } = project

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-title"
      onClick={onClose}
    >
      {/* Stop click propagation inside the modal panel so clicking content doesn't close it */}
      <div
        ref={panelRef}
        className={`modal-panel ${project.color}`}
        onClick={(event) => event.stopPropagation()}
      >
        {/* Top telemetry bar */}
        <div className="modal-header">
          <div className="modal-meta">
            <span className="mono">{project.id} // CASE_STUDY</span>
            <span className={`division-dot ${project.color}`}>{project.division}</span>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close case study modal"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Headline & key metadata */}
        <h3 id="case-study-title" className="modal-title">
          {project.title}
        </h3>
        <p className="modal-summary">{project.summary}</p>

        <div className="modal-kpi-strip">
          <div>
            <span className="mono">PRIMARY IMPACT</span>
            <strong>{project.metric}</strong>
          </div>
          <div>
            <span className="mono">CLIENT SECTOR</span>
            <strong>{caseStudy.clientSector}</strong>
          </div>
          <div>
            <span className="mono">DELIVERY WINDOW</span>
            <strong>{caseStudy.deploymentDuration}</strong>
          </div>
        </div>

        {/* Challenge & System Architecture */}
        <div className="modal-body-grid">
          <div className="modal-block">
            <span className="mono">01 // THE OPERATIONAL CHALLENGE</span>
            <p>{caseStudy.challenge}</p>
          </div>
          <div className="modal-block">
            <span className="mono">02 // C137 SYSTEM ARCHITECTURE</span>
            <p>{caseStudy.architecture}</p>
          </div>
        </div>

        {/* Verified Outcomes & Shipped Deliverables */}
        <div className="modal-lists-grid">
          <div className="modal-list-box">
            <div className="modal-list-heading">
              <ShieldCheck size={15} />
              <span className="mono">VERIFIED OUTCOMES</span>
            </div>
            <ul>
              {caseStudy.outcomes.map((outcome) => (
                <li key={outcome}>
                  <CircleCheck size={14} />
                  <span>{outcome}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="modal-list-box">
            <div className="modal-list-heading">
              <Layers size={15} />
              <span className="mono">SHIPPED DELIVERABLES</span>
            </div>
            <ul>
              {caseStudy.deliverables.map((item) => (
                <li key={item}>
                  <Check size={14} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Footer stack tags & conversion CTA */}
        <div className="modal-footer">
          <div className="tag-list">
            {project.stack.map((tech) => (
              <span key={tech}>{tech}</span>
            ))}
          </div>
          <div className="modal-actions">
            <button type="button" className="button button-ghost" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="button button-primary"
              onClick={() => onStartSimilarProject(project)}
            >
              Deploy a Similar System <ArrowUpRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
