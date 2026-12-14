import { BrandLogo } from "@/components/shared/brand-logo";
import { SiteFooter } from "@/components/shared/site-footer";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  CalendarCheck,
  Check,
  CircleCheck,
  Heart,
  MessageCircle,
  Network,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import {
  FeatureCarousel,
  FaqSection,
  LandingMotion,
  MarketingNavigation,
  PricingSection,
  ProductPreview,
} from "./landing-interactions";
import styles from "./landing.module.css";

const questions = [
  [
    "Is BelivrHQ only for large churches?",
    "Not at all. The Essentials plan starts at $5 USD per month, with local currency options, while Community and Network add room for more members, staff and locations. Enterprise is designed around the needs of a wider church network. Essentials, Community and Network have yearly options with 5% savings compared with twelve monthly payments. Enterprise pricing and billing terms are negotiated with you.",
  ],
  [
    "Can each branch manage its own work?",
    "Yes. BelivrHQ separates branch records and permissions, while authorised HQ users can work across their church's locations. A person's role and permissions still determine what they can see and change.",
  ],
  [
    "Can we bring our existing member records?",
    "BelivrHQ supports member imports. You can prepare your data using the import template and review errors before correcting your records. Larger migration and onboarding needs can be discussed as part of an Enterprise rollout.",
  ],
  [
    "How do WhatsApp, SMS, email and payments work?",
    "Church administrators can connect supported provider accounts and choose providers for each channel. Email, SMS, WhatsApp, live calls and payment processing have their own provider requirements and usage charges; those charges are separate from the software plan.",
  ],
  [
    "Who gets access to financial records and analytics?",
    "Access follows permissions, not simply the plan a church chooses. Financial records have their own access controls. Analytics is reserved for church administrators and super administrators; HQ status on its own does not grant analytics access.",
  ],
  [
    "Can we subscribe to these plans today?",
    "Choose Essentials, Community or Network during registration, review your plan and verify your card securely to activate your workspace. New churches receive one free month of Essentials after card verification. Yearly billing saves 5%. Automatic renewal can be cancelled from Plan & Billing; automatic charging becomes available after merchant approval. Enterprise pricing and onboarding scope are agreed with BelivrHQ before payment.",
  ],
] as const;

export function LandingPage() {
  return (
    <LandingMotion>
      <a href="#landing-content" className={styles.skipLink}>
        Skip to content
      </a>
      <MarketingNavigation />
      <main id="landing-content" tabIndex={-1}>
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.heroAmbient} aria-hidden="true" />
          <div className={styles.heroCopy}>
            <span className={styles.heroLabel}>
              <span /> CHURCH MANAGEMENT SOFTWARE
            </span>
            <h1 id="hero-title">
              Make church management easier,
              <br /><em>one step at a time.</em>
            </h1>
            <p>
              Manage members, attendance, giving and branches in one place.
            </p>
            <div className={styles.heroActions}>
              <Link href="/register" className={styles.primaryButton}>
                Start for free <ArrowUpRight size={18} />
              </Link>
              <a href="#product" className={styles.secondaryButton}>
                Explore features <ArrowDownRight size={18} />
              </a>
            </div>
            <div className={styles.heroPromise}>
              <span>
                <Check size={14} /> Spend less time on admin and more time with people.
              </span>
              <span>
                <Check size={14} /> Keep your whole church connected.
              </span>
            </div>
          </div>
          <ProductPreview />
        </section>

        <section
          id="product"
          className={styles.productSection}
          aria-labelledby="product-title"
        >
          <div className={styles.sectionIntro}>
            <div>
              <h2 id="product-title">
                Manage your church&apos;s <em>daily work.</em>
              </h2>
            </div>
            <p>
              Keep member records, track giving and coordinate your teams
              from one workspace.
            </p>
          </div>
          <FeatureCarousel>
            <article className={styles.peopleFeature}>
              <span className={styles.featureIcon}>
                <Users size={23} />
              </span>
              <h3>
                Members &amp; visitors
              </h3>
              <p>
                Store member details, keep families together and assign visitor
                follow-ups to your team.
              </p>
              <div className={styles.featureTags}>
                <span>Members & families</span>
                <span>Visitors & follow-up</span>
                <span>Pastoral care</span>
              </div>
              <div className={styles.peopleIllustration} aria-hidden="true">
                <div className={styles.peopleOrbit} />
                <span className={styles.personOne}>AO</span>
                <span className={styles.personTwo}>EM</span>
                <span className={styles.personThree}>JT</span>
                <div className={styles.personCard}>
                  <span>
                    <Heart size={15} />
                  </span>
                  <div>
                    Visitor follow-up<strong>Assigned to your team</strong>
                  </div>
                  <CircleCheck size={16} />
                </div>
                <span className={styles.personFour}>KN</span>
              </div>
            </article>
            <article className={styles.attendanceFeature}>
              <span className={styles.featureIcon}>
                <CalendarCheck size={23} />
              </span>
              <h3>
                Attendance
              </h3>
              <p>
                Mark members present or enter a total headcount. Review attendance
                for each service.
              </p>
              <div className={styles.smallRoster} aria-hidden="true">
                <div>
                  <span className={styles.rosterCheck}>
                    <Check size={12} />
                  </span>
                  <span>Adult service</span>
                  <small>Ready</small>
                </div>
                <div>
                  <span className={styles.rosterCheck}>
                    <Check size={12} />
                  </span>
                  <span>Children&apos;s ministry</span>
                  <small>Ready</small>
                </div>
                <div>
                  <span className={styles.rosterCheck}>
                    <Check size={12} />
                  </span>
                  <span>Midweek fellowship</span>
                  <small>Ready</small>
                </div>
              </div>
            </article>
            <article className={styles.givingFeature}>
              <span className={styles.featureIcon}>
                <Wallet size={23} />
              </span>
              <h3>
                Giving &amp; reports
              </h3>
              <p>
                Record cash, bank and online donations. Issue receipts and
                review giving by category.
              </p>
              <div className={styles.givingIllustration} aria-hidden="true">
                <div>
                  <span>Giving, brought together</span>
                  <span>
                    <ShieldCheck size={16} />
                  </span>
                </div>
                <div className={styles.givingSegments}>
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
                <div className={styles.givingLegend}>
                  <span>
                    <i /> Tithes
                  </span>
                  <span>
                    <i /> Offerings
                  </span>
                  <span>
                    <i /> Projects
                  </span>
                </div>
              </div>
            </article>
            <article className={styles.communicationFeature}>
              <span className={styles.featureIcon}><MessageCircle size={23} /></span>
              <h3>Communication</h3>
              <p>Send announcements and reminders by email, SMS or WhatsApp using your connected providers.</p>
              <div className={styles.featureTags}>
                <span>Email</span><span>SMS</span><span>WhatsApp</span>
              </div>
              <div className={styles.messageIllustration} aria-hidden="true">
                <span><MessageCircle size={15} /> A little encouragement</span>
                <p>We’re glad you’re part of the family. See you on Sunday!</p>
                <small><Check size={13} /> Keep the conversation going</small>
              </div>
            </article>
            <article className={styles.teamFeature}>
              <span className={styles.featureIcon}><Network size={23} /></span>
              <h3>Teams &amp; groups</h3>
              <p>Organise departments and cell groups, assign leaders and keep track of who belongs to each team.</p>
              <div className={styles.featureTags}>
                <span>Departments</span><span>Teams</span><span>Cell groups</span>
              </div>
              <div className={styles.teamIllustration} aria-hidden="true">
                <span><Heart size={18} /> A place to serve</span>
                <div><span>Welcome</span><span>Worship</span><span>Care</span></div>
              </div>
            </article>
          </FeatureCarousel>
        </section>

        <section
          id="enterprise"
          className={styles.enterpriseSection}
          aria-labelledby="enterprise-title"
        >
          <div className={styles.enterpriseInner}>
            <div className={styles.enterpriseCopy}>
              <h2 id="enterprise-title">
                Manage every branch
                <br />
                <em>in one place.</em>
              </h2>
              <p>
                Each branch manages its members and activities. Authorised HQ
                staff can view records across the church.
              </p>
              <ul>
                <li>
                  <Check size={16} /> Separate branch records
                </li>
                <li>
                  <Check size={16} /> HQ oversight across branches
                </li>
                <li>
                  <Check size={16} /> Staff access by responsibility
                </li>
              </ul>
              <a href="#pricing" className={styles.limeButton}>
                View plans <ArrowUpRight size={17} />
              </a>
            </div>
            <div
              className={styles.networkIllustration}
              aria-label="Illustration of church HQ connected to three branch workspaces"
            >
              <div className={styles.networkGrid} />
              <svg
                viewBox="0 0 500 390"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M250 105V190M250 190H90V263M250 190H410V263M250 190V291"
                  stroke="#9cb692"
                  strokeOpacity=".55"
                  fill="none"
                  strokeDasharray="4 5"
                />
                <circle cx="250" cy="190" r="5" fill="#d1e98c" />
              </svg>
              <div className={styles.hqNode}>
                <span className={styles.nodeIcon}>
                  <Building2 size={23} />
                </span>
                <div>
                  Church HQ<strong>A shared view.</strong>
                </div>
                <span className={styles.nodePill}>Oversight</span>
              </div>
              <div className={`${styles.branchNode} ${styles.branchOne}`}>
                <span>
                  <Building2 size={18} />
                </span>
                <strong>Central</strong>
                <small>Local ownership</small>
              </div>
              <div className={`${styles.branchNode} ${styles.branchTwo}`}>
                <span>
                  <Building2 size={18} />
                </span>
                <strong>North</strong>
                <small>Local ownership</small>
              </div>
              <div className={`${styles.branchNode} ${styles.branchThree}`}>
                <span>
                  <Building2 size={18} />
                </span>
                <strong>West</strong>
                <small>Local ownership</small>
              </div>
            </div>
          </div>
        </section>

        <section
          className={styles.integrationsSection}
          aria-labelledby="integrations-title"
        >
          <div>
            <h2 id="integrations-title">
              Connect your <em>providers.</em>
            </h2>
            <p>
              Connect your email, messaging and payment accounts to send updates
              and receive online giving.
            </p>
          </div>
          <div className={styles.providerGrid}>
            <article>
              <span>
                <MessageCircle size={17} /> SMS &amp; WhatsApp
              </span>
              <div>
                Twilio <i /> Termii <i /> Meta
              </div>
              <small>WhatsApp, SMS & live calls</small>
            </article>
            <article>
              <span>
                <ArrowUpRight size={17} /> Email
              </span>
              <div>
                Resend <i /> SendGrid <i /> Mailgun
              </div>
              <small>Email with your own sender identity</small>
            </article>
            <article>
              <span>
                <Wallet size={17} /> Payments
              </span>
              <div>
                Paystack <i /> Flutterwave
              </div>
              <small>Connect your payment provider</small>
            </article>
          </div>
        </section>

        <PricingSection />

        <FaqSection questions={questions} />
        <section className={styles.finalCta} aria-labelledby="closing-title">
          <div className={styles.ctaIllustration} aria-hidden="true">
            <span><Users size={24} /></span>
            <div className={styles.ctaMark}>
              <BrandLogo variant="mark" emblemClassName="size-12" />
            </div>
            <span><CalendarCheck size={24} /></span>
          </div>
          <span className={styles.eyebrow}>YOUR NEXT STEP</span>
          <h2 id="closing-title">
            Bring your church&apos;s work <em>together.</em>
          </h2>
          <p>Give your team one place to manage members, services and giving.</p>
          <div className={styles.ctaActions}>
            <Link href="/register" className={styles.primaryButton}>
              Create your church workspace <ArrowUpRight size={18} />
            </Link>
            <a href="#pricing" className={styles.secondaryButton}>
              View plans <ArrowUpRight size={18} />
            </a>
          </div>
        </section>
      </main>
      <SiteFooter variant="landing" />
    </LandingMotion>
  );
}
