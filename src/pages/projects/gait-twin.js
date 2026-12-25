import * as React from 'react'
import { Link } from 'gatsby'
import { FaArrowLeft, FaArrowRight } from 'react-icons/fa'
import Layout from '../../components/layout'
import Seo from '../../components/seo'
import SmartLink from '../../components/ui/SmartLink'
import gaitOverview from '../../images/project_tiles/gait_twin.svg'
import gaitShare from '../../images/project_tiles/gait_twin.png'
import '../../components/project-pages/digital-twin-project.css'

const description =
  'A wearable port-Hamiltonian digital twin of gait: exploring which walking mechanics sparse measurements can recover and which need additional sensing.'

const GaitTwinPage = () => (
  <Layout headerVariant="compact">
    <div className="dt-page">
      <section className="dt-hero">
        <div className="dt-shell dt-hero__grid">
          <div className="dt-hero__copy">
            <p className="dt-eyebrow">World Models / Wearable sensing / Gait mechanics</p>
            <h1>Gait Twin</h1>
            <p className="dt-hero__subtitle">{description}</p>
            <div className="dt-actions">
              <SmartLink
                className="dt-button dt-button--primary"
                to="https://gait-twin.secure.cvc-lab.org/"
              >
                Open Gait Twin demo <FaArrowRight aria-hidden="true" />
              </SmartLink>
              <Link className="dt-button" to="/projects/">
                <FaArrowLeft aria-hidden="true" /> All projects
              </Link>
            </div>
            <p className="dt-access">
              Access required. Sign in through the CVC secure site to open the research demo.
            </p>
          </div>
          <figure className="dt-hero__figure dt-hero__figure--contain">
            <img
              src={gaitOverview}
              width="1200"
              height="750"
              alt="Conceptual workflow: wearable measurements feed a structured dynamics model, then a measurement check determines whether to recover a quantity, add sensing, or abstain."
              decoding="async"
            />
            <figcaption>
              Conceptual overview of the research question; the illustration does not show measured
              motion or experimental results.
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="dt-section">
        <div className="dt-shell">
          <div className="dt-section-heading">
            <p className="dt-eyebrow">Research goal</p>
            <h2>Connect a sensor reading to a physical claim.</h2>
            <p>
              Walking involves motion, contact forces, and joint moments. A sparse wearable rig
              observes only part of that system. Gait Twin studies how an energy-based mechanics
              model can connect these observations while making missing information explicit.
            </p>
          </div>
          <div className="dt-feature-grid">
            <article className="dt-feature">
              <p className="dt-feature__kicker">Observe</p>
              <h3>Start with the sensors</h3>
              <p>Identify which motion and contact measurements are actually available.</p>
            </article>
            <article className="dt-feature">
              <p className="dt-feature__kicker">Model</p>
              <h3>Preserve physical structure</h3>
              <p>Use port-Hamiltonian dynamics to connect motion, energy, and mechanical inputs.</p>
            </article>
            <article className="dt-feature">
              <p className="dt-feature__kicker">Audit</p>
              <h3>Check recoverability</h3>
              <p>Ask whether the measurements determine a requested force or joint moment.</p>
            </article>
            <article className="dt-feature">
              <p className="dt-feature__kicker">Extend</p>
              <h3>Specify the next measurement</h3>
              <p>
                Map which additional sensors are needed before making a stronger physical claim.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="dt-section dt-section--muted">
        <div className="dt-shell">
          <div className="dt-section-heading">
            <p className="dt-eyebrow">Current scope and next steps</p>
            <h2>Keep the evidence visible.</h2>
            <p>
              The research includes synthetic mechanics studies and a real-data ankle application.
              Synthetic recovery, reference-model consistency, and wearable measurements support
              different claims; the detailed demo keeps those evidence categories separate.
              Full-body and clinical use require further sensing and validation.
            </p>
            <p>
              The next step is to test the required sensing configurations against independent
              measurements, then expand the quantities the twin can support. The intended impact is
              more interpretable wearable gait analysis, including research in Parkinson&apos;s
              disease.
            </p>
          </div>
        </div>
      </section>
    </div>
  </Layout>
)

export default GaitTwinPage

export const Head = ({ location }) => (
  <Seo
    pathname={location.pathname}
    title="Gait Twin"
    description={description}
    image={gaitShare}
    imageAlt="Gait Twin conceptual workflow: observe, model, check"
  />
)
