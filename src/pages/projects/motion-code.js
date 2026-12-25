import * as React from 'react'
import Layout from '../../components/layout'
import Seo from '../../components/seo'
import BackLink from '../../components/ui/BackLink'
import PageHeader from '../../components/ui/PageHeader'
import collectionsFigure from '../../images/projects/motion_code/figure1a-collections.png'
import firstProcessFigure from '../../images/publications/PUB_Motion_Code.png'
import secondProcessFigure from '../../images/projects/motion_code/figure1c-second-process.png'
import './motion-code.css'

const paperUrl = 'https://arxiv.org/html/2402.14081v3'
const codeUrl = 'https://github.com/mpnguyen2/motion_code'
const paperTitle =
  'Motion Code: Robust Time Series Classification and Forecasting via Sparse Variational Multi-Stochastic Processes Learning'

const stages = [
  {
    title: 'Noisy observations',
    explanation:
      'Several recordings can follow the same broad pattern while differing at individual times. Increase the noise to see how that pattern becomes harder to read.',
  },
  {
    title: 'Sparse timestamps',
    explanation:
      'The outlined circles mark a few times along each reference curve. In the paper, informative timestamps are learned jointly from the collection; these positions are chosen by hand.',
  },
  {
    title: 'Shared dynamics',
    explanation:
      'The two prescribed reference curves make the underlying patterns visible. Motion Code learns process models for classification and forecasting; this illustration does not run that inference.',
  },
]

// Deterministic synthetic signals keep the explanatory chart stable across SSR and hydration.
// No samples, predictions, fitted timestamps, or uncertainty estimates from the paper are used.
const referenceSignal = (time, group) =>
  group === 0
    ? 0.46 + 0.25 * Math.sin(time * Math.PI * 2.2 - 0.8)
    : 0.5 + 0.23 * Math.cos(time * Math.PI * 2.4 + 0.1)
const x = time => 54 + time * 672
const y = value => 252 - value * 204
const knots = [0.06, 0.22, 0.39, 0.57, 0.73, 0.93]
const curvePath = group =>
  Array.from({ length: 101 }, (_, index) => {
    const time = index / 100
    return `${index ? 'L' : 'M'}${x(time)},${y(referenceSignal(time, group))}`
  }).join(' ')

const MotionCodeIllustration = () => {
  const [stage, setStage] = React.useState(0)
  const [noise, setNoise] = React.useState(28)
  const [playing, setPlaying] = React.useState(false)

  React.useEffect(() => {
    if (!playing) return undefined
    const timer = window.setInterval(() => setStage(current => (current + 1) % stages.length), 3500)
    const pauseWhenHidden = () => {
      if (document.hidden) setPlaying(false)
    }
    document.addEventListener('visibilitychange', pauseWhenHidden)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', pauseWhenHidden)
    }
  }, [playing])

  return (
    <div className="motion-code-demo">
      <div className="motion-code-demo-top">
        <span className="motion-code-label">Synthetic illustration</span>
        <button
          type="button"
          className="motion-code-button"
          aria-pressed={playing}
          onClick={() => setPlaying(current => !current)}
        >
          {playing ? 'Pause walkthrough' : 'Play walkthrough'}
        </button>
      </div>
      <div className="motion-code-steps" role="group" aria-label="Illustration stages">
        {stages.map((item, index) => (
          <button
            type="button"
            key={item.title}
            aria-pressed={stage === index}
            onClick={() => {
              setPlaying(false)
              setStage(index)
            }}
          >
            <span aria-hidden="true">0{index + 1}</span> {item.title}
          </button>
        ))}
      </div>
      <svg
        className="motion-code-chart"
        viewBox="0 0 780 302"
        role="img"
        aria-labelledby="motion-code-chart-title motion-code-chart-description"
      >
        <title id="motion-code-chart-title">{stages[stage].title}</title>
        <desc id="motion-code-chart-description">
          Synthetic observations around two different smooth curves. Selected stages reveal manually
          chosen timestamps and the reference curves. Neither the data nor the curves are
          experimental results.
        </desc>
        {[0, 0.5, 1].map(value => (
          <g key={value} className="motion-code-grid">
            <line x1="54" x2="726" y1={y(value)} y2={y(value)} />
            <text x="38" y={y(value) + 5} textAnchor="end">
              {value}
            </text>
          </g>
        ))}
        {[0, 0.25, 0.5, 0.75, 1].map(time => (
          <text key={time} x={x(time)} y="275" textAnchor="middle">
            {time}
          </text>
        ))}
        <text x="390" y="298" textAnchor="middle">
          Normalized time
        </text>
        {[0, 1].map(group => (
          <g key={group} className={`motion-code-process motion-code-process--${group}`}>
            {Array.from({ length: 90 }, (_, index) => {
              const time = (index + 0.4 * Math.sin(index * 3 + group)) / 90
              const offset =
                (Math.sin(index * 7.13 + group * 4) + Math.cos(index * 3.17)) * noise * 0.002
              return (
                <circle
                  key={index}
                  className="motion-code-observation"
                  cx={x(time)}
                  cy={y(referenceSignal(time, group) + offset)}
                  r="2.5"
                />
              )
            })}
            {stage === 2 && <path d={curvePath(group)} className="motion-code-reference" />}
            {stage >= 1 &&
              knots.map(time => (
                <circle
                  key={time}
                  className="motion-code-knot"
                  cx={x(time)}
                  cy={y(referenceSignal(time, group))}
                  r="6"
                />
              ))}
          </g>
        ))}
      </svg>
      <div className="motion-code-demo-bottom">
        <div className="motion-code-legend" aria-label="Plot legend">
          <span className="motion-code-key motion-code-key--0">Process A</span>
          <span className="motion-code-key motion-code-key--1">Process B</span>
          {stage >= 1 && <span>Outlined circles: selected times</span>}
        </div>
        <label className="motion-code-noise" htmlFor="motion-code-noise">
          Illustrative noise
          <input
            id="motion-code-noise"
            type="range"
            min="0"
            max="50"
            value={noise}
            aria-valuetext={`${noise} of 50, illustrative units`}
            onChange={event => setNoise(Number(event.target.value))}
          />
        </label>
      </div>
      <p className="motion-code-stage-description" aria-live="polite" aria-atomic="true">
        {stages[stage].explanation}
      </p>
      <p className="motion-code-caption">
        This is an explanatory drawing with synthetic samples and fixed reference curves. The noise
        control changes the drawing; it does not fit a model or reproduce a benchmark.
      </p>
    </div>
  )
}

const MotionCodePage = () => (
  <Layout headerVariant="compact">
    <article className="motion-code-page">
      <div className="motion-code-shell">
        <PageHeader
          title="Motion Code"
          eyebrow="AI for Science · Time series · arXiv 2024"
          lede="Robust time series classification and forecasting via sparse variational multi-stochastic processes learning."
          back={<BackLink to="/projects/">All projects</BackLink>}
        >
          <p className="motion-code-authors">Chandrajit Bajaj · Minh Nguyen</p>
          <div className="motion-code-actions">
            <a
              className="motion-code-button motion-code-button--primary"
              href="https://arxiv.org/pdf/2402.14081v3"
            >
              Paper PDF
            </a>
            <a className="motion-code-button" href={paperUrl}>
              Read paper
            </a>
            <a className="motion-code-button" href={codeUrl}>
              Code and notebooks
            </a>
          </div>
        </PageHeader>

        <section className="motion-code-section" aria-labelledby="motion-code-goal">
          <p className="motion-code-label">Goal</p>
          <h2 id="motion-code-goal">Find common dynamics in noisy recordings</h2>
          <p>
            Motion Code represents collections of time series as continuous-time stochastic
            processes. It learns a compact signature for each process and informative timestamps
            shared across recordings, supporting classification and forecasting with irregular
            observations. <a href={`${paperUrl}#S2`}>Method in the paper</a>
          </p>
          <div className="motion-code-method">
            <div>
              <span>01</span>
              <h3>Collect</h3>
              <p>Group recordings by their underlying process.</p>
            </div>
            <div>
              <span>02</span>
              <h3>Learn</h3>
              <p>Jointly optimize process kernels, motion codes, and a shared timestamp map.</p>
            </div>
            <div>
              <span>03</span>
              <h3>Use</h3>
              <p>Classify a new sequence or forecast a process with uncertainty.</p>
            </div>
          </div>
        </section>

        <section className="motion-code-section" aria-labelledby="motion-code-demo-title">
          <p className="motion-code-label">Explore the idea</p>
          <h2 id="motion-code-demo-title">From recordings to a readable pattern</h2>
          <MotionCodeIllustration />
        </section>

        <section className="motion-code-section" aria-labelledby="motion-code-figures">
          <p className="motion-code-label">Figures from the paper</p>
          <h2 id="motion-code-figures">Pronunciation recordings and informative timestamps</h2>
          <div className="motion-code-gallery">
            {[
              [
                collectionsFigure,
                'Noisy collections',
                'Mixed pronunciation recordings for two words, from Figure 1a.',
              ],
              [
                firstProcessFigure,
                '“Absorptivity”',
                'Recordings and learned informative timestamps for absorptivity, from Figure 1b.',
              ],
              [
                secondProcessFigure,
                '“Anything”',
                'Recordings and learned informative timestamps for anything, from Figure 1c.',
              ],
            ].map(([src, title, alt]) => (
              <figure key={title}>
                <a href={src} aria-label={`Open full-size paper figure: ${title}`}>
                  <img src={src} alt={alt} width="640" height="480" loading="lazy" />
                </a>
                <figcaption>{title}</figcaption>
              </figure>
            ))}
          </div>
          <p className="motion-code-caption">
            Original Figure 1 panels from{' '}
            <a href={`${paperUrl}#S1.F1`}>Bajaj and Nguyen, arXiv v3</a>. Select a panel to view the
            original image.
          </p>
        </section>

        <section className="motion-code-section" aria-labelledby="motion-code-results">
          <p className="motion-code-label">Reported results</p>
          <h2 id="motion-code-results">Classification on audio and wearable recordings</h2>
          <p>
            Selected accuracies from Tables 3–4 of the paper. The comparison column is the best
            other reported method across both tables; ties are retained.
          </p>
          <div className="motion-code-table-wrap">
            <table>
              <caption>Reported classification accuracy (%)</caption>
              <thead>
                <tr>
                  <th scope="col">Dataset</th>
                  <th scope="col">Motion Code</th>
                  <th scope="col">Best reported comparator</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Pronunciation audio</th>
                  <td>87.50</td>
                  <td>87.50 · TSF</td>
                </tr>
                <tr>
                  <th scope="row">Parkinson setting 1</th>
                  <td>70.81</td>
                  <td>70.81 · RISE</td>
                </tr>
                <tr>
                  <th scope="row">Parkinson setting 2</th>
                  <td>54.31</td>
                  <td>53.61 · RISE</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="motion-code-caption">
            Setting 1 separates no tremor from mild tremor while on medication. Setting 2 adds
            moderate/severe tremor independently of medication state. These are research
            classification tasks. <a href={`${paperUrl}#S3`}>Full experimental setup and tables</a>
          </p>
        </section>

        <section
          className="motion-code-section motion-code-two-column"
          aria-label="Limits and next steps"
        >
          <div>
            <p className="motion-code-label">Limitations</p>
            <h2>Read performance in context</h2>
            <p>
              The model assumes Gaussian observation noise. Forecasting uses a shared prediction for
              each collection, and Table 5 shows that performance varies by dataset.
            </p>
            <p>
              This page reports the paper’s experiments; it supplies no new validation or clinical
              assessment. A high score in one setup does not establish transfer to a new sensor,
              cohort, or collection process.
            </p>
          </div>
          <div>
            <p className="motion-code-label">Next steps</p>
            <h2>Make the evidence easier to reproduce</h2>
            <p>Proposed follow-up work, not completed results:</p>
            <ul>
              <li>Reproduce the tables from a pinned code revision and document dataset access.</li>
              <li>
                Measure sensitivity to noise, missing observations, and the number of selected
                timestamps.
              </li>
              <li>
                Test transfer to held-out devices and participants before considering new
                applications.
              </li>
            </ul>
          </div>
        </section>

        <section className="motion-code-section" aria-labelledby="motion-code-resources">
          <p className="motion-code-label">Reproducibility</p>
          <h2 id="motion-code-resources">Start with the author implementation</h2>
          <p>
            The <a href={codeUrl}>repository</a> provides saved models, a tutorial notebook,
            classification and forecasting benchmarks, and visualization scripts. Its README
            documents data downloads and requirements; datasets are obtained separately.
          </p>
          <div className="motion-code-resource-links">
            <a href={`${codeUrl}/blob/master/tutorial_notebook.ipynb`}>Tutorial notebook ↗</a>
            <a href={`${codeUrl}/blob/master/README.md`}>Reproduction instructions ↗</a>
            <a href="https://arxiv.org/abs/2402.14081v3">Version and citation ↗</a>
          </div>
          <p className="motion-code-citation">
            Chandrajit Bajaj and Minh Nguyen. <cite>{paperTitle}</cite>. arXiv:2402.14081, version
            3, November 25, 2024. Earlier versions used the title “Robust Learning of Noisy Time
            Series Collections Using Stochastic Process Models with Motion Codes.”
          </p>
        </section>
      </div>
    </article>
  </Layout>
)

export default MotionCodePage

export const Head = ({ location }) => (
  <Seo
    pathname={location.pathname}
    title="Motion Code"
    description="Sparse stochastic-process learning for noisy time series: the method, paper figures, reported results, and an interactive explanation."
    image={firstProcessFigure}
    imageAlt="Motion Code paper figure showing noisy pronunciation recordings and informative timestamps"
  />
)
