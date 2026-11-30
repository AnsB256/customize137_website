import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleCheck,
  Copy,
  Cpu,
  Database,
  GitBranch,
  Globe2,
  Loader2,
  Mail,
  Menu,
  Network,
  RotateCcw,
  X,
  Zap,
} from 'lucide-react'
import {
  divisions,
  portfolio,
  processSteps,
  type Division,
  type PortfolioProject,
} from './data/siteData'
import BrandLogo from './components/BrandLogo'
import CaseStudyModal from './components/CaseStudyModal'

/** Primary top-bar navigation anchors */
const navItems = ['Solutions', 'Architecture', 'Work', 'Process', 'Why 137'] as const

/** Available portfolio filter tabs in Section 03 (#work) */
const portfolioFilters = [
  'All Deployments',
  'Software Engineering',
  'Embedded & IoT',
  'Graphics & UI/UX',
] as const

/** Selectable service pills in Section 06 (#contact) */
const inquiryServiceOptions = [
  'Software Engineering',
  'Embedded & IoT',
  'Graphics & Design',
] as const

/**
 * Optional backend endpoint for direct form submissions (e.g., Formspree, Resend,
 * or a custom FastAPI/Node webhook). Configure `VITE_CONTACT_API_URL` in `.env`.
 */
const CONTACT_API_URL = import.meta.env.VITE_CONTACT_API_URL as string | undefined
const DRAFT_STORAGE_KEY = 'c137_brief_draft_v1'

interface InquiryFormData {
  name: string
  organization: string
  email: string
  phone: string
  timeline: string
  scope: string
  brief: string
}

type ValidatedField = 'name' | 'email' | 'phone' | 'brief'
type FormErrors = Partial<Record<ValidatedField, string>>

const EMPTY_FORM_DATA: InquiryFormData = {
  name: '',
  organization: '',
  email: '',
  phone: '',
  timeline: '',
  scope: '',
  brief: '',
}

function normalizePhone(raw: string): string {
  const cleaned = raw.trim().replace(/[^\d+\-()\s]/g, '').replace(/\s+/g, ' ')
  return cleaned
}

function validateField(field: ValidatedField, value: string): string | undefined {
  const trimmed = value.trim()
  if (field === 'name') {
    if (!trimmed) return 'Enter your name so we know who to address.'
    if (trimmed.length < 2) return 'Enter at least 2 characters for your name.'
  }
  if (field === 'email') {
    if (!trimmed) return 'Enter a work email so an engineer can reply.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
      return 'Enter a valid email address, e.g. you@company.com.'
    }
  }
  if (field === 'phone' && trimmed.length > 0) {
    const digits = trimmed.replace(/\D/g, '')
    if (digits.length < 7 || digits.length > 15) {
      return 'Enter a valid phone number with 7–15 digits, e.g. +256 700 123 456.'
    }
  }
  if (field === 'brief') {
    if (!trimmed) return 'Describe what you are building so we can prepare an architecture review.'
    if (trimmed.length < 15) return 'Add a sentence or two (at least 15 characters) about your goal.'
  }
  return undefined
}

function loadSavedDraft(): { formData: InquiryFormData; selectedServices: string[] } | null {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as {
      formData?: Partial<InquiryFormData>
      selectedServices?: unknown
    }
    const mergedData: InquiryFormData = { ...EMPTY_FORM_DATA, ...(parsed.formData ?? {}) }
    const services = Array.isArray(parsed.selectedServices)
      ? parsed.selectedServices.filter(
          (item): item is string =>
            typeof item === 'string' &&
            (inquiryServiceOptions as readonly string[]).includes(item),
        )
      : ['Software Engineering']
    return {
      formData: mergedData,
      selectedServices: services.length > 0 ? services : ['Software Engineering'],
    }
  } catch {
    return null
  }
}

/**
 * Main Application Component (`src/App.tsx`)
 * ----------------------------------------------------------------------------
 * Orchestrates the Customize137 single-page systems platform:
 * - Sticky responsive navigation header
 * - Hero section with interactive 3-layer `ArchitecturePipeline`
 * - Section 01: Core Capabilities (`PillarCard` grid linked to portfolio filters)
 * - Section 02: Unified C137 Core Architecture diagram
 * - Section 03: Filterable Portfolio Grid + interactive `CaseStudyModal`
 * - Section 04: 4-Stage Engineering Loop
 * - Section 05: The 137 Synergy value proposition
 * - Section 06: Hybrid API + Email/Clipboard Project Brief Inquiry Form
 */
function App() {
  const initialDraft = loadSavedDraft()

  // Mobile navigation drawer state & container ref for outside-click dismissal
  const [menuOpen, setMenuOpen] = useState(false)
  const headerRef = useRef<HTMLElement>(null)

  // Active category filter in the Selected Deployments (#work) section
  const [filter, setFilter] = useState<string>('All Deployments')

  // Highlighted node index (0..2) in the Hero interactive system map
  const [activeNode, setActiveNode] = useState(1)

  // Currently active project for the Case Study detail modal (`null` when closed)
  const [activeCaseStudy, setActiveCaseStudy] = useState<PortfolioProject | null>(null)

  // Contact form submission, error recovery, validation & draft states
  const [submitted, setSubmitted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deliveredViaApi, setDeliveredViaApi] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [copiedBrief, setCopiedBrief] = useState(false)
  const [copyError, setCopyError] = useState<string | null>(null)
  const [formErrors, setFormErrors] = useState<FormErrors>({})
  const [serviceHint, setServiceHint] = useState<string | null>(null)
  const [selectedServices, setSelectedServices] = useState<string[]>(
    () => initialDraft?.selectedServices ?? ['Software Engineering'],
  )
  const [formData, setFormData] = useState<InquiryFormData>(
    () => initialDraft?.formData ?? EMPTY_FORM_DATA,
  )

  const hasDraftContent =
    formData.name.trim().length > 0 ||
    formData.organization.trim().length > 0 ||
    formData.email.trim().length > 0 ||
    formData.phone.trim().length > 0 ||
    formData.timeline.length > 0 ||
    formData.scope.length > 0 ||
    formData.brief.trim().length > 0

  // Close mobile navigation drawer on Escape key or outside click
  useEffect(() => {
    if (!menuOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      }
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handlePointerDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handlePointerDown)
    }
  }, [menuOpen])

  // Auto-persist in-progress technical brief draft to localStorage
  useEffect(() => {
    try {
      if (hasDraftContent) {
        localStorage.setItem(
          DRAFT_STORAGE_KEY,
          JSON.stringify({ formData, selectedServices }),
        )
      } else {
        localStorage.removeItem(DRAFT_STORAGE_KEY)
      }
    } catch {
      // Ignore storage quota or private-browsing restrictions
    }
  }, [formData, selectedServices, hasDraftContent])

  // Filter portfolio items based on the active category pill
  const filteredProjects =
    filter === 'All Deployments'
      ? portfolio
      : portfolio.filter((project) => project.division === filter)

  /**
   * Toggles a discipline pill in the inquiry form while ensuring at least one
   * discipline stays selected.
   */
  const toggleService = (service: string) => {
    setServiceHint(null)
    setSelectedServices((current) => {
      if (current.includes(service)) {
        if (current.length === 1) {
          setServiceHint('Keep at least one discipline selected.')
          return current
        }
        return current.filter((item) => item !== service)
      }
      return [...current, service]
    })
  }

  /**
   * Updates a form field and clears any active validation error as the user fixes it.
   */
  const updateFormField = (field: keyof InquiryFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (submitError) setSubmitError(null)
    if (field === 'name' || field === 'email' || field === 'phone' || field === 'brief') {
      if (formErrors[field]) {
        const nextError = validateField(field, value)
        setFormErrors((prev) => ({ ...prev, [field]: nextError }))
      }
    }
  }

  /**
   * Normalizes whitespace/formatting on blur and runs accessible inline validation.
   */
  const handleFieldBlur = (field: ValidatedField) => {
    setFormData((prev) => {
      const normalized =
        field === 'phone'
          ? normalizePhone(prev.phone)
          : field === 'email'
            ? prev.email.trim().toLowerCase()
            : prev[field].trim()
      const error = validateField(field, normalized)
      setFormErrors((curr) => ({ ...curr, [field]: error }))
      return normalized === prev[field] ? prev : { ...prev, [field]: normalized }
    })
  }

  /**
   * Resets the inquiry form and clears any saved draft.
   */
  const handleClearDraft = () => {
    setFormData(EMPTY_FORM_DATA)
    setSelectedServices(['Software Engineering'])
    setFormErrors({})
    setSubmitError(null)
    setServiceHint(null)
    setSubmitted(false)
    setDeliveredViaApi(false)
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY)
    } catch {
      // Ignore storage restrictions
    }
  }

  /**
   * Filters Section 03 (#work) to a specific division and scrolls smoothly.
   */
  const handleSelectPortfolioCategory = (category: PortfolioProject['division']) => {
    setFilter(category)
    document.getElementById('work')?.scrollIntoView({ behavior: 'smooth' })
  }

  /**
   * Clicking a capability pillar card in Section 01 (#solutions) filters
   * Section 03 (#work) to that division's deployments and scrolls smoothly.
   */
  const handleSelectDivisionWork = (division: Division) => {
    handleSelectPortfolioCategory(division.portfolioCategory)
  }

  /**
   * Triggered from inside `CaseStudyModal` when the user clicks
   * "Deploy a Similar System". Closes the modal, pre-selects the relevant
   * engineering discipline, pre-fills a reference note if the brief is blank,
   * and scrolls to the inquiry form (#contact).
   */
  const handleStartSimilarProject = (project: PortfolioProject) => {
    const serviceMap: Record<PortfolioProject['division'], string> = {
      'Software Engineering': 'Software Engineering',
      'Embedded & IoT': 'Embedded & IoT',
      'Graphics & UI/UX': 'Graphics & Design',
    }
    const mappedService = serviceMap[project.division]

    setSelectedServices((current) =>
      current.includes(mappedService) ? current : [...current, mappedService],
    )
    setFormData((prev) => ({
      ...prev,
      brief:
        prev.brief.trim().length > 0
          ? prev.brief
          : `Reference deployment: ${project.id} (${project.title}). We are looking to architect a similar system for `,
    }))
    setActiveCaseStudy(null)
    setSubmitted(false)
    setSubmitError(null)
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })
  }

  /**
   * Formats the plain-text technical brief used for both clipboard copy
   * and the fallback `mailto:` email body.
   */
  const formatBriefSummaryText = () =>
    [
      `Client Name: ${formData.name.trim()}`,
      `Organization: ${formData.organization.trim() || 'N/A'}`,
      `Work Email: ${formData.email.trim()}`,
      `Phone: ${normalizePhone(formData.phone) || 'N/A'}`,
      `Disciplines: ${selectedServices.join(', ') || 'General Systems Engineering'}`,
      `Timeline: ${formData.timeline || 'Not specified'}`,
      `Estimated Scope: ${formData.scope || 'Not specified'}`,
      '',
      'Technical Brief:',
      formData.brief.trim(),
    ].join('\n')

  /**
   * Builds a `mailto:` URI pre-populated with subject and formatted brief body.
   */
  const buildMailtoHref = () => {
    const subject = encodeURIComponent(
      `[C137 Brief] ${formData.organization.trim() || formData.name.trim() || 'New System Inquiry'} (${
        selectedServices.join(', ') || 'General'
      })`,
    )
    const body = encodeURIComponent(formatBriefSummaryText())
    return `mailto:hello@customize137.com?subject=${subject}&body=${body}`
  }

  /**
   * Copies the formatted brief to the user's clipboard with visible fallback error feedback.
   */
  const handleCopyBrief = async () => {
    setCopyError(null)
    try {
      if (!navigator.clipboard) {
        throw new Error('Clipboard API unavailable')
      }
      await navigator.clipboard.writeText(formatBriefSummaryText())
      setCopiedBrief(true)
      window.setTimeout(() => setCopiedBrief(false), 2500)
    } catch {
      setCopyError(
        'Clipboard access is blocked in this browser context. Use "Open in Email Client" or email hello@customize137.com directly.',
      )
    }
  }

  /**
   * Validates, normalizes, and submits the project brief:
   * 1. Validates required fields and normalizes whitespace/phone/email silently.
   * 2. Persists a local backup copy in `localStorage`.
   * 3. If `VITE_CONTACT_API_URL` is configured, POSTs JSON and surfaces a clear
   *    recovery alert with Retry + email fallback if delivery fails.
   * 4. If no API endpoint is configured, transitions to an honest "One step left"
   *    dispatch screen for Email or Clipboard delivery.
   */
  const submitBrief = async () => {
    const normalized: InquiryFormData = {
      name: formData.name.trim(),
      organization: formData.organization.trim(),
      email: formData.email.trim().toLowerCase(),
      phone: normalizePhone(formData.phone),
      timeline: formData.timeline,
      scope: formData.scope,
      brief: formData.brief.trim(),
    }
    setFormData(normalized)

    const nextErrors: FormErrors = {
      name: validateField('name', normalized.name),
      email: validateField('email', normalized.email),
      phone: validateField('phone', normalized.phone),
      brief: validateField('brief', normalized.brief),
    }

    const firstInvalidField = (['name', 'email', 'phone', 'brief'] as const).find(
      (key) => Boolean(nextErrors[key]),
    )
    setFormErrors(nextErrors)

    if (firstInvalidField) {
      document.getElementById(`brief-${firstInvalidField}`)?.focus()
      return
    }

    setIsSubmitting(true)
    setSubmitError(null)
    setCopyError(null)
    setDeliveredViaApi(false)

    const payload = {
      ...normalized,
      disciplines: selectedServices,
      submittedAt: new Date().toISOString(),
    }

    // Save locally as a safeguard
    try {
      const existing = JSON.parse(localStorage.getItem('c137_inquiries') || '[]')
      localStorage.setItem('c137_inquiries', JSON.stringify([payload, ...existing].slice(0, 20)))
    } catch {
      // Ignore storage quota or private-browsing restrictions
    }

    // If a backend endpoint (e.g. Formspree / Resend webhook) is configured, POST it
    if (CONTACT_API_URL) {
      try {
        const response = await fetch(CONTACT_API_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(payload),
        })
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`)
        }
        setDeliveredViaApi(true)
        setIsSubmitting(false)
        setSubmitted(true)
        try {
          localStorage.removeItem(DRAFT_STORAGE_KEY)
        } catch {
          // Ignore storage restrictions
        }
        return
      } catch {
        setIsSubmitting(false)
        setSubmitError(
          'Automatic transmission could not reach our server. Your brief is still saved below—retry now or dispatch it directly via email.',
        )
        return
      }
    }

    setIsSubmitting(false)
    setSubmitted(true)
  }

  const handleFormSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    await submitBrief()
  }

  return (
    <div className="site-shell">
      {/* =====================================================================
          STICKY TOP NAVIGATION BAR
          ===================================================================== */}
      <header ref={headerRef} className="navbar">
        <a className="brand-lockup" href="#top" aria-label="Customize137 home">
          <BrandLogo />
          <span className="brand-name">
            Customize<span>137</span>
          </span>
          <span className="brand-badge">SYSTEMS LTD</span>
        </a>

        <nav className={`desktop-nav ${menuOpen ? 'mobile-open' : ''}`} aria-label="Primary">
          {navItems.map((item) => (
            <a
              key={item}
              href={`#${item.toLowerCase().replace(' ', '-')}`}
              onClick={() => setMenuOpen(false)}
            >
              {item}
            </a>
          ))}
        </nav>

        <div className="nav-actions">
          <span className="status">
            <i /> All Systems Operational
          </span>
          <a className="button button-light nav-cta" href="#contact" onClick={() => setMenuOpen(false)}>
            Deploy a Project <ArrowUpRight size={15} aria-hidden="true" />
          </a>
          <button
            type="button"
            className="menu-toggle"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </header>

      <main id="top">
        {/* ===================================================================
            HERO SECTION & INTERACTIVE SYSTEM PIPELINE
            =================================================================== */}
        <section className="hero section-grid">
          <div className="crosshair crosshair-tl">+</div>
          <div className="crosshair crosshair-tr">+</div>

          <div className="hero-copy">
            <div className="eyebrow">
              <span className="live-dot" /> SYSTEM ARCHITECTURE <b>//</b> SOFTWARE · EMBEDDED ·
              DESIGN
            </div>
            <h1>
              Infrastructure for <em>intelligent</em> systems.
            </h1>
            <p className="hero-lede">
              Customize137 engineers production-grade web platforms, precision IoT and embedded
              firmware, and cohesive brand systems&mdash;built from silicon to cloud.
            </p>
            <div className="hero-actions">
              <a className="button button-primary" href="#contact">
                Start Building <ArrowUpRight size={17} />
              </a>
              <a className="button button-ghost mono" href="#architecture">
                Explore Architecture <ChevronDown size={15} />
              </a>
            </div>
            <div className="hero-proof">
              <span>
                <CircleCheck size={15} /> Production-ready by design
              </span>
              <span>
                <CircleCheck size={15} /> Kampala · East Africa
              </span>
            </div>
          </div>

          <ArchitecturePipeline
            activeNode={activeNode}
            setActiveNode={setActiveNode}
            onInspectDivision={handleSelectPortfolioCategory}
          />
        </section>

        {/* ===================================================================
            KEY TELEMETRY & RELIABILITY METRICS STRIP
            =================================================================== */}
        <section className="metrics-strip" aria-label="Key system metrics">
          <div>
            <strong>03</strong>
            <span>integrated disciplines</span>
          </div>
          <div>
            <strong>137</strong>
            <span>the systems mindset</span>
          </div>
          <div>
            <strong>
              99.8<span>%</span>
            </strong>
            <span>field link reliability</span>
          </div>
          <div>
            <strong>
              24<span>/7</span>
            </strong>
            <span>observability built in</span>
          </div>
        </section>

        {/* ===================================================================
            SECTION 01: CORE CAPABILITIES (SOLUTIONS)
            =================================================================== */}
        <section className="section" id="solutions">
          <SectionHeader
            index="01"
            label="Core capabilities"
            title={
              <>
                Three disciplines. <em>One system.</em>
              </>
            }
            description="The best products happen at the intersection of disciplines. We keep the whole architecture in view, from the first schematic to the final interface."
          />
          <div className="pillar-grid">
            {divisions.map((division) => (
              <PillarCard
                key={division.id}
                division={division}
                onSelect={() => handleSelectDivisionWork(division)}
              />
            ))}
          </div>
        </section>

        {/* ===================================================================
            SECTION 02: UNIFIED ARCHITECTURE DIAGRAM
            =================================================================== */}
        <section className="section architecture-section" id="architecture">
          <SectionHeader
            index="02"
            label="How we connect it"
            title={
              <>
                Architecture that <em>holds together.</em>
              </>
            }
            description="A single technical partner across the stack means fewer handoffs, faster decisions, and systems that work as one."
          />
          <div className="architecture-diagram">
            <div className="diagram-side">
              <span className="mono">INPUTS</span>
              <b>Ideas</b>
              <b>Constraints</b>
              <b>Ambition</b>
            </div>
            <div className="diagram-core">
              <div className="core-ring">
                <span>137</span>
              </div>
              <div className="core-label">
                <span className="mono">C137 // CORE</span>
                <b>
                  Unified
                  <br />
                  delivery system
                </b>
              </div>
            </div>
            <div className="diagram-side right">
              <span className="mono">OUTPUTS</span>
              <b>Reliable software</b>
              <b>Connected hardware</b>
              <b>Clear products</b>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 03: SELECTED DEPLOYMENTS (PORTFOLIO & CASE STUDIES)
            =================================================================== */}
        <section className="section work-section" id="work">
          <SectionHeader
            index="03"
            label="Selected deployments"
            title={
              <>
                Proof over <em>promises.</em>
              </>
            }
            description="A sample of the systems we have designed, shipped, and made observable. Select any deployment to inspect its architecture and outcomes."
          />
          <div className="filter-row" role="tablist" aria-label="Filter deployments by discipline">
            {portfolioFilters.map((item) => (
              <button
                type="button"
                key={item}
                role="tab"
                aria-selected={filter === item}
                className={filter === item ? 'active' : ''}
                onClick={() => setFilter(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <div className="portfolio-grid">
            {filteredProjects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onSelect={() => setActiveCaseStudy(project)}
              />
            ))}
          </div>
        </section>

        {/* ===================================================================
            SECTION 04: THE ENGINEERING LOOP (PROCESS)
            =================================================================== */}
        <section className="section process-section" id="process">
          <SectionHeader
            index="04"
            label="The engineering loop"
            title={
              <>
                From first sketch to <em>field signal.</em>
              </>
            }
            description="A rigorous, transparent process that keeps momentum high and surprises low."
          />
          <div className="process-grid">
            {processSteps.map((step, index) => (
              <div className="process-card" key={step.id}>
                <span className="step-number">0{index + 1}</span>
                <div className="step-line" />
                <span className="mono">{step.label}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ===================================================================
            SECTION 05: WHY 137 (INTEGRATION SYNERGY)
            =================================================================== */}
        <section className="why-section" id="why-137">
          <div className="why-glow" />
          <div className="section-header compact">
            <span className="section-index">05</span>
            <span className="eyebrow">The 137 synergy</span>
          </div>
          <div className="why-content">
            <h2>
              Complexity is inevitable.
              <br />
              <em>Integration is a choice.</em>
            </h2>
            <p>
              When hardware, software, and product design live under one roof, the seams disappear.
              Decisions get faster, quality gets higher, and your team gets a partner who sees the
              whole system.
            </p>
            <a className="text-link" href="#contact">
              Talk to an engineer <ArrowUpRight size={16} />
            </a>
          </div>
          <div className="why-signals">
            <div>
              <Zap size={18} />
              <b>Faster iteration</b>
              <span>One team, fewer handoffs.</span>
            </div>
            <div>
              <Network size={18} />
              <b>Native integration</b>
              <span>Interfaces designed together.</span>
            </div>
            <div>
              <Globe2 size={18} />
              <b>Built for reality</b>
              <span>Field-tested, not theoretical.</span>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 06: START A CONVERSATION (TECHNICAL BRIEF INQUIRY FORM)
            =================================================================== */}
        <section className="section contact-section" id="contact">
          <SectionHeader
            index="06"
            label="Start a conversation"
            title={
              <>
                What are you <em>building?</em>
              </>
            }
            description="Give us the shape of the problem. We will bring the architecture review."
          />
          <div className="contact-grid">
            <div className="contact-aside">
              <div className="availability">
                <i /> Accepting new projects <span>Q4 2026</span>
              </div>
              <h3>
                Let&apos;s make the
                <br />
                <em>next system</em> real.
              </h3>
              <p>Tell us where you are, where you want to go, and what is in the way.</p>
              <div className="contact-details">
                <a href="mailto:hello@customize137.com">
                  hello@customize137.com <ArrowUpRight size={14} />
                </a>
                <span>Kampala, Uganda · EAT (UTC+3)</span>
                <span className="mono">RESPONSE_SLA: &lt; 2 BUSINESS DAYS</span>
              </div>
            </div>

            <form className="inquiry-form" onSubmit={handleFormSubmit} noValidate>
              {submitted ? (
                <div
                  className={`success-state ${deliveredViaApi ? 'is-delivered' : 'is-pending-dispatch'}`}
                  role="status"
                  aria-live="polite"
                >
                  {deliveredViaApi ? (
                    <CircleCheck size={42} aria-hidden="true" />
                  ) : (
                    <Mail size={42} aria-hidden="true" />
                  )}
                  <span className="mono">
                    {deliveredViaApi ? 'TRANSMISSION_RECEIVED' : 'ACTION_REQUIRED // STEP 2 OF 2'}
                  </span>
                  <h3>
                    {deliveredViaApi
                      ? "We've received your brief."
                      : 'One step left: send your brief.'}
                  </h3>
                  <p>
                    {deliveredViaApi ? (
                      <>
                        Thank you{formData.name ? `, ${formData.name}` : ''}. Your brief for{' '}
                        <strong>{selectedServices.join(', ')}</strong> was delivered and a copy was
                        saved locally. An engineer will reply to{' '}
                        <strong>{formData.email}</strong> within two business days.
                      </>
                    ) : (
                      <>
                        Your brief for <strong>{selectedServices.join(', ')}</strong> is formatted
                        and saved in this browser, but <strong>has not been sent yet</strong>. Open
                        it in your email client or copy it below to send to{' '}
                        <strong>hello@customize137.com</strong>.
                      </>
                    )}
                  </p>
                  {copyError && (
                    <div className="form-alert" role="alert">
                      <AlertTriangle size={16} aria-hidden="true" />
                      <span>{copyError}</span>
                    </div>
                  )}
                  <div className="success-actions">
                    {!deliveredViaApi && (
                      <a className="button button-primary" href={buildMailtoHref()}>
                        Open in Email Client <ArrowUpRight size={15} aria-hidden="true" />
                      </a>
                    )}
                    <button
                      className="button button-ghost"
                      type="button"
                      onClick={handleCopyBrief}
                    >
                      {copiedBrief ? (
                        <Check size={15} aria-hidden="true" />
                      ) : (
                        <Copy size={15} aria-hidden="true" />
                      )}
                      {copiedBrief ? 'Brief Copied' : 'Copy Technical Brief'}
                    </button>
                    <button
                      className="button button-ghost"
                      type="button"
                      onClick={() => {
                        setSubmitted(false)
                        setCopyError(null)
                      }}
                    >
                      Edit brief
                    </button>
                    <button
                      className="button button-ghost"
                      type="button"
                      onClick={handleClearDraft}
                    >
                      Start a new brief
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="form-heading">
                    <span className="mono">PROJECT_CONFIG // ~1 MIN</span>
                    <div className="form-heading-status">
                      {hasDraftContent ? (
                        <>
                          <span className="draft-status">DRAFT SAVED</span>
                          <button
                            type="button"
                            className="draft-clear"
                            onClick={handleClearDraft}
                          >
                            <RotateCcw size={12} aria-hidden="true" /> Clear
                          </button>
                        </>
                      ) : (
                        <span>READY</span>
                      )}
                    </div>
                  </div>

                  {submitError && (
                    <div className="form-alert" role="alert">
                      <AlertTriangle size={18} aria-hidden="true" />
                      <div className="form-alert-body">
                        <p>{submitError}</p>
                        <div className="form-alert-actions">
                          <button
                            type="button"
                            className="button button-primary"
                            onClick={() => void submitBrief()}
                            disabled={isSubmitting}
                          >
                            Retry transmission
                          </button>
                          <a className="button button-ghost" href={buildMailtoHref()}>
                            Send via Email <ArrowUpRight size={14} aria-hidden="true" />
                          </a>
                          <button
                            type="button"
                            className="button button-ghost"
                            onClick={handleCopyBrief}
                          >
                            {copiedBrief ? 'Brief Copied' : 'Copy Brief'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {copyError && (
                    <div className="form-alert" role="alert">
                      <AlertTriangle size={16} aria-hidden="true" />
                      <span>{copyError}</span>
                    </div>
                  )}

                  <fieldset className="form-section">
                    <legend className="form-section-legend">01 // Contact Details</legend>
                    <div className="form-row">
                      <label htmlFor="brief-name">
                        <span className="field-label">
                          <span>Client name</span>
                        </span>
                        <input
                          id="brief-name"
                          name="name"
                          type="text"
                          autoComplete="name"
                          required
                          aria-invalid={Boolean(formErrors.name)}
                          aria-describedby={formErrors.name ? 'brief-name-error' : undefined}
                          placeholder="e.g. Amina Nsubuga"
                          value={formData.name}
                          onChange={(e) => updateFormField('name', e.target.value)}
                          onBlur={() => handleFieldBlur('name')}
                        />
                        {formErrors.name && (
                          <span id="brief-name-error" className="field-error" role="alert">
                            {formErrors.name}
                          </span>
                        )}
                      </label>
                      <label htmlFor="brief-email">
                        <span className="field-label">
                          <span>Work email</span>
                        </span>
                        <input
                          id="brief-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          inputMode="email"
                          required
                          aria-invalid={Boolean(formErrors.email)}
                          aria-describedby={formErrors.email ? 'brief-email-error' : undefined}
                          placeholder="you@company.com"
                          value={formData.email}
                          onChange={(e) => updateFormField('email', e.target.value)}
                          onBlur={() => handleFieldBlur('email')}
                        />
                        {formErrors.email && (
                          <span id="brief-email-error" className="field-error" role="alert">
                            {formErrors.email}
                          </span>
                        )}
                      </label>
                    </div>
                    <div className="form-row">
                      <label htmlFor="brief-organization">
                        <span className="field-label">
                          <span>Organization</span>
                          <span className="optional">(optional)</span>
                        </span>
                        <input
                          id="brief-organization"
                          name="organization"
                          type="text"
                          autoComplete="organization"
                          placeholder="Company or team"
                          value={formData.organization}
                          onChange={(e) => updateFormField('organization', e.target.value)}
                        />
                      </label>
                      <label htmlFor="brief-phone">
                        <span className="field-label">
                          <span>Phone</span>
                          <span className="optional">(optional)</span>
                        </span>
                        <input
                          id="brief-phone"
                          name="tel"
                          type="tel"
                          autoComplete="tel"
                          inputMode="tel"
                          aria-invalid={Boolean(formErrors.phone)}
                          aria-describedby={formErrors.phone ? 'brief-phone-error' : undefined}
                          placeholder="+256 700 000 000"
                          value={formData.phone}
                          onChange={(e) => updateFormField('phone', e.target.value)}
                          onBlur={() => handleFieldBlur('phone')}
                        />
                        {formErrors.phone && (
                          <span id="brief-phone-error" className="field-error" role="alert">
                            {formErrors.phone}
                          </span>
                        )}
                      </label>
                    </div>
                  </fieldset>

                  <fieldset className="form-section">
                    <legend className="form-section-legend">02 // Project Scope</legend>
                    <div className="service-field">
                      <span className="field-label">
                        <span>What should we build?</span>
                      </span>
                      <div className="service-toggles" role="group" aria-label="Engineering disciplines">
                        {inquiryServiceOptions.map((service) => {
                          const isSelected = selectedServices.includes(service)
                          return (
                            <button
                              type="button"
                              key={service}
                              aria-pressed={isSelected}
                              className={isSelected ? 'selected' : ''}
                              onClick={() => toggleService(service)}
                            >
                              {isSelected && <Check size={14} aria-hidden="true" />}
                              {service}
                            </button>
                          )
                        })}
                      </div>
                      {serviceHint && (
                        <span className="field-hint" role="status">
                          {serviceHint}
                        </span>
                      )}
                    </div>

                    <div className="form-row">
                      <label htmlFor="brief-timeline">
                        <span className="field-label">
                          <span>Timeline</span>
                          <span className="optional">(optional)</span>
                        </span>
                        <span className="select-wrap">
                          <select
                            id="brief-timeline"
                            name="timeline"
                            value={formData.timeline}
                            onChange={(e) => updateFormField('timeline', e.target.value)}
                          >
                            <option value="">Select a timeline</option>
                            <option value="1–3 months">1–3 months</option>
                            <option value="3–6 months">3–6 months</option>
                            <option value="6+ months">6+ months</option>
                          </select>
                          <ChevronDown className="select-chevron" size={16} aria-hidden="true" />
                        </span>
                      </label>
                      <label htmlFor="brief-scope">
                        <span className="field-label">
                          <span>Estimated scope</span>
                          <span className="optional">(optional)</span>
                        </span>
                        <span className="select-wrap">
                          <select
                            id="brief-scope"
                            name="scope"
                            value={formData.scope}
                            onChange={(e) => updateFormField('scope', e.target.value)}
                          >
                            <option value="">Select a scope</option>
                            <option value="Focused build">Focused build</option>
                            <option value="Multi-phase system">Multi-phase system</option>
                            <option value="Exploration / advisory">Exploration / advisory</option>
                          </select>
                          <ChevronDown className="select-chevron" size={16} aria-hidden="true" />
                        </span>
                      </label>
                    </div>

                    <label htmlFor="brief-brief">
                      <span className="field-label">
                        <span>Technical brief</span>
                      </span>
                      <textarea
                        id="brief-brief"
                        name="brief"
                        required
                        aria-invalid={Boolean(formErrors.brief)}
                        aria-describedby={formErrors.brief ? 'brief-brief-error' : undefined}
                        placeholder="What are you trying to make possible? Share goals, constraints, or hardware/software targets."
                        rows={4}
                        value={formData.brief}
                        onChange={(e) => updateFormField('brief', e.target.value)}
                        onBlur={() => handleFieldBlur('brief')}
                      />
                      {formErrors.brief && (
                        <span id="brief-brief-error" className="field-error" role="alert">
                          {formErrors.brief}
                        </span>
                      )}
                    </label>
                  </fieldset>

                  <button
                    className="button button-primary submit-button"
                    type="submit"
                    disabled={isSubmitting}
                    aria-busy={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={16} className="spin" aria-hidden="true" />
                        Transmitting brief…
                      </>
                    ) : CONTACT_API_URL ? (
                      <>
                        Transmit project brief <ArrowUpRight size={16} aria-hidden="true" />
                      </>
                    ) : (
                      <>
                        Prepare email brief <ArrowUpRight size={16} aria-hidden="true" />
                      </>
                    )}
                  </button>
                  {!CONTACT_API_URL && (
                    <p className="submit-note">
                      Prepares a formatted brief you can send via your email client or copy to
                      clipboard.
                    </p>
                  )}
                </>
              )}
            </form>
          </div>
        </section>
      </main>

      {/* =====================================================================
          CASE STUDY DETAIL MODAL (OPENED BY SELECTING ANY PROJECT CARD)
          ===================================================================== */}
      <CaseStudyModal
        project={activeCaseStudy}
        onClose={() => setActiveCaseStudy(null)}
        onStartSimilarProject={handleStartSimilarProject}
      />

      {/* =====================================================================
          SITE FOOTER
          ===================================================================== */}
      <footer className="footer">
        <div className="footer-top">
          <div>
            <BrandLogo />
            <p>
              Systems for the physical
              <br />
              and digital world.
            </p>
          </div>
          <div className="footer-links">
            <div>
              <span className="mono">EXPLORE</span>
              <a href="#solutions">Solutions</a>
              <a href="#work">Work</a>
              <a href="#process">Process</a>
            </div>
            <div>
              <span className="mono">CONNECT</span>
              <a href="mailto:hello@customize137.com">Email us</a>
              <a href="#contact">Start a project</a>
              <a href="https://github.com" target="_blank" rel="noreferrer">
                GitHub <GitBranch size={13} />
              </a>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 Customize137 Systems Limited. All rights reserved.</span>
          <span className="status">
            <i /> All systems operational
          </span>
          <span className="mono">SYS_V137.1.0</span>
        </div>
      </footer>
    </div>
  )
}

/**
 * Hero Interactive System Map (`ArchitecturePipeline`)
 * Highlights how Customize137 connects physical edge hardware, cloud backend
 * infrastructure, and human interfaces into a single cohesive loop.
 */
function ArchitecturePipeline({
  activeNode,
  setActiveNode,
  onInspectDivision,
}: {
  activeNode: number
  setActiveNode: (value: number) => void
  onInspectDivision: (category: PortfolioProject['division']) => void
}) {
  const nodes: Array<{
    icon: typeof Cpu
    number: string
    label: string
    title: string
    details: readonly string[]
    color: 'orange' | 'blue' | 'teal'
    division: PortfolioProject['division']
    outcome: string
  }> = [
    {
      icon: Cpu,
      number: '01',
      label: 'SILICON & EDGE',
      title: 'The physical layer',
      details: ['ESP32 / ARM Cortex', 'LoRaWAN Link: 99.8%', 'PCB & 3D CAD Enclosure'],
      color: 'orange',
      division: 'Embedded & IoT',
      outcome: 'Low-power sensor nodes, custom PCBs, and weatherproof telemetry hardware.',
    },
    {
      icon: Database,
      number: '02',
      label: 'CLOUD & CORE',
      title: 'The intelligence layer',
      details: ['Docker / PostgreSQL', 'Multi-Tier Approval Engine', 'REST / GraphQL APIs'],
      color: 'blue',
      division: 'Software Engineering',
      outcome: 'Resilient APIs, RBAC approval workflows, and containerized data platforms.',
    },
    {
      icon: Globe2,
      number: '03',
      label: 'INTERFACE & BRAND',
      title: 'The human layer',
      details: ['Figma System Tokens', '3D Product Render', 'WCAG AA UI'],
      color: 'teal',
      division: 'Graphics & UI/UX',
      outcome: 'Accessible product interfaces, design systems, and 3D hardware visuals.',
    },
  ]

  const current = nodes[activeNode] ?? nodes[1]

  return (
    <div className="pipeline-wrap">
      <div className="pipeline-meta">
        <span className="mono">LIVE SYSTEM MAP</span>
        <span>
          <i /> CONNECTED
        </span>
      </div>
      <div className="pipeline" role="group" aria-label="System architecture layers">
        {nodes.map((node, index) => {
          const Icon = node.icon
          const isSelected = activeNode === index
          return (
            <button
              type="button"
              key={node.number}
              aria-pressed={isSelected}
              className={`pipeline-node ${node.color} ${isSelected ? 'selected' : ''}`}
              onMouseEnter={() => setActiveNode(index)}
              onFocus={() => setActiveNode(index)}
              onClick={() => setActiveNode(index)}
            >
              <div className="node-top">
                <span className="node-number">{node.number}</span>
                <Icon size={17} aria-hidden="true" />
                <span className="mono">{node.label}</span>
              </div>
              <strong>{node.title}</strong>
              <div className="node-details">
                {node.details.map((detail) => (
                  <span key={detail}>
                    <i />
                    {detail}
                  </span>
                ))}
              </div>
            </button>
          )
        })}
      </div>
      <div className="pipeline-inspector" aria-live="polite">
        <p>{current.outcome}</p>
        <button
          type="button"
          className="pipeline-inspect-btn"
          onClick={() => onInspectDivision(current.division)}
        >
          View {current.division} work <ArrowUpRight size={14} aria-hidden="true" />
        </button>
      </div>
      <div className="pipeline-rail">
        <span />
        <span />
        <span />
      </div>
      <div className="pipeline-footer">
        <span className="mono">C137_CORE</span>
        <a href="#architecture">
          One connected system <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      </div>
    </div>
  )
}

/**
 * Standardized 3-column section header with index number, eyebrow label,
 * display heading, and lead description.
 */
function SectionHeader({
  index,
  label,
  title,
  description,
}: {
  index: string
  label: string
  title: React.ReactNode
  description: string
}) {
  return (
    <div className="section-header">
      <div>
        <span className="section-index">{index}</span>
        <span className="eyebrow">{label}</span>
      </div>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  )
}

/**
 * Capability Pillar Card (`PillarCard`)
 * Displays one of the 3 core Customize137 divisions with a tailored interactive
 * telemetry preview (terminal logs, MCU schematic stats, or design tokens).
 */
function PillarCard({
  division,
  onSelect,
}: {
  division: Division
  onSelect: () => void
}) {
  return (
    <article
      className={`pillar-card ${division.color}`}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect()
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`Explore ${division.name} deployments`}
    >
      <div className="card-glow" />
      <div className="pillar-top">
        <span className="mono">{division.tag}</span>
        <span className="card-arrow">
          <ArrowUpRight size={17} />
        </span>
      </div>
      <h3>{division.name}</h3>
      <p>{division.summary}</p>

      {/* Division-specific visual telemetry preview */}
      <div className="preview">
        {division.id === 'software' ? (
          <>
            <div className="terminal-top">
              <span />
              <span />
              <span />
              <b>deploy.log</b>
            </div>
            <code>
              <i>200</i> OK · container: c137-core-api
              <br />
              <span>→ migrations complete</span>
              <br />
              <span>→ healthcheck passed in 42ms</span>
            </code>
          </>
        ) : division.id === 'embedded' ? (
          <>
            <div className="chip-visual">
              <Cpu size={38} />
              <span>3.3V</span>
              <span>99.8%</span>
            </div>
            <code>
              CHIP_ID: C137-MCU
              <br />
              <span>STATUS: NOMINAL / 24°C</span>
            </code>
          </>
        ) : (
          <>
            <div className="swatches">
              <i />
              <i />
              <i />
              <i />
            </div>
            <div className="bezier">
              <span>◌</span>
              <span>⌁</span>
              <span>+</span>
              <span>◌</span>
            </div>
            <code>
              TOKEN_SET: C137_DARK_V2
              <br />
              <span>CONTRAST: WCAG AA</span>
            </code>
          </>
        )}
      </div>

      <div className="deliverables">
        {division.deliverables.map((item) => (
          <span key={item}>
            <Check size={13} />
            {item}
          </span>
        ))}
      </div>
      <div className="tag-list">
        {division.stack.map((item) => (
          <span key={item}>{item}</span>
        ))}
      </div>
    </article>
  )
}

/**
 * Portfolio Deployment Card (`ProjectCard`)
 * Clicking opens the detailed `CaseStudyModal` for this deployment.
 */
function ProjectCard({
  project,
  onSelect,
}: {
  project: PortfolioProject
  onSelect: () => void
}) {
  return (
    <article
      className="project-card"
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect()
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`Open case study for ${project.title}`}
    >
      <div className="project-top">
        <span className="mono">{project.id}</span>
        <span className={`division-dot ${project.color}`}>{project.division}</span>
      </div>
      <h3>{project.title}</h3>
      <p>{project.summary}</p>
      <div className="project-bottom">
        <div className="project-metric-row">
          <strong>{project.metric}</strong>
          <span className="case-study-hint mono">CASE STUDY ↗</span>
        </div>
        <div className="tag-list">
          {project.stack.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
      </div>
      <ArrowUpRight className="project-arrow" size={17} />
    </article>
  )
}

export default App
