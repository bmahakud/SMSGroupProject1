'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardList,
  Compass,
  FolderKanban,
  Gauge,
  Layers,
  MapPin,
  Menu,
  ShieldCheck,
  Sliders,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { SmsGroupLogo } from './SmsGroupLogo';
import styles from './LandingPage.module.css';

const PLATFORM_FEATURES = [
  {
    title: 'Production Capacity Planning',
    description:
      'Visualize available production capacity and monitor monthly utilization across every shop.',
    icon: Gauge,
  },
  {
    title: 'Project Planning',
    description:
      'Organize projects and timelines while tracking task progress and delivery requirements.',
    icon: FolderKanban,
  },
  {
    title: 'Workforce & Resource Allocation',
    description:
      'Understand resource distribution across departments and plan workloads efficiently.',
    icon: Users,
  },
  {
    title: 'Performance Analytics',
    description:
      'Monitor KPIs and operational performance, and generate informative executive reports.',
    icon: BarChart3,
  },
];

const WORKFLOW_STEPS = [
  {
    step: 'Step 01',
    title: 'Plan',
    description: 'Define projects, milestones, and shop-floor production requirements.',
    icon: ClipboardList,
  },
  {
    step: 'Step 02',
    title: 'Allocate',
    description: 'Distribute available capacity and workforce hours across departments.',
    icon: Sliders,
  },
  {
    step: 'Step 03',
    title: 'Monitor',
    description: 'Track utilization performance, resolve bottlenecks, and optimize operations.',
    icon: Activity,
  },
];

const PLATFORM_BENEFITS = [
  {
    title: 'Better Capacity Visibility',
    description: 'Gain a clear 12-month view of plant capacity versus scheduled demand.',
    icon: Compass,
  },
  {
    title: 'Smarter Resource Utilization',
    description: 'Balance Welding, Machining, Assembly, Roll Repair, and Plating loads.',
    icon: Layers,
  },
  {
    title: 'Improved Project Coordination',
    description: 'Synchronize WBS schedules, equipment weights, and delivery targets.',
    icon: CheckCircle2,
  },
  {
    title: 'Data-Driven Decisions',
    description: 'Turn live operational metrics and benchmarks into confident action.',
    icon: TrendingUp,
  },
];

const SAMPLE_DEPARTMENTS = [
  { name: 'Welding', utilization: 88 },
  { name: 'Machining', utilization: 92 },
  { name: 'Assembly', utilization: 79 },
  { name: 'Roll Repair (R&R)', utilization: 84 },
  { name: 'Plating', utilization: 74 },
];

const SAMPLE_PROJECTS = [
  {
    wbs: 'WBS-2026-104',
    customer: 'Hot Strip Mill Modernization',
    equipment: 'Finishing Stand Housing',
    cdd: '15 Nov 2026',
    hours: '4,850 hrs',
    status: 'On Track',
  },
  {
    wbs: 'WBS-2026-118',
    customer: 'Continuous Caster Upgrade',
    equipment: 'Segment Assembly Unit',
    cdd: '20 Dec 2026',
    hours: '3,420 hrs',
    status: 'Active',
  },
  {
    wbs: 'WBS-2026-127',
    customer: 'Cold Rolling Complex',
    equipment: 'Work Roll Chock Set',
    cdd: '10 Jan 2027',
    hours: '2,180 hrs',
    status: 'Planned',
  },
];

export const LandingPage: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleAnchorClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string
  ) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className={styles.pageWrapper}>
      {/* ====================================================================
          SECTION 1: TOP UTILITY BAR + STICKY NAVIGATION BAR
          ==================================================================== */}
      <div className={styles.headerWrapper}>
        <div className={styles.topUtilityBar}>
          <div className={styles.container}>
            <div className={styles.topUtilityInner}>
              <div className={styles.topUtilityLeft}>
                <span className={styles.topUtilityItem}>
                  <Building2 size={13} color="#EA580C" />
                  <span>SMS Group Enterprise Plant</span>
                </span>
                <span className={styles.topUtilityItem}>
                  <MapPin size={13} color="#EA580C" />
                  <span>Bhubaneswar Operations</span>
                </span>
                <span className={styles.topUtilityItem}>
                  <ShieldCheck size={13} color="#EA580C" />
                  <span>12-Month Capacity Horizon</span>
                </span>
              </div>

              <div className={styles.topUtilityRight}>
                <Link href="/login" className={styles.topUtilityTag}>
                  Enterprise Portal Access
                </Link>
              </div>
            </div>
          </div>
        </div>

        <header className={styles.navbar}>
          <div className={styles.container}>
            <div className={styles.navInner}>
              <a
                href="#home"
                onClick={(e) => handleAnchorClick(e, 'home')}
                className={styles.brandGroup}
                aria-label="SMS Group Capacity Planning Home"
              >
                <SmsGroupLogo height={30} textColor="#0F2942" />
                <span className={styles.brandDivider} aria-hidden="true" />
                <span className={styles.brandProduct}>Capacity Planning</span>
              </a>

              <nav className={styles.navDesktop} aria-label="Primary Navigation">
                <a
                  href="#home"
                  onClick={(e) => handleAnchorClick(e, 'home')}
                  className={styles.navLinkActive}
                >
                  Home
                </a>
                <a
                  href="#features"
                  onClick={(e) => handleAnchorClick(e, 'features')}
                  className={styles.navLink}
                >
                  Features
                </a>
                <a
                  href="#solutions"
                  onClick={(e) => handleAnchorClick(e, 'solutions')}
                  className={styles.navLink}
                >
                  Solutions
                </a>
                <a
                  href="#about"
                  onClick={(e) => handleAnchorClick(e, 'about')}
                  className={styles.navLink}
                >
                  About
                </a>
                <a
                  href="#contact"
                  onClick={(e) => handleAnchorClick(e, 'contact')}
                  className={styles.navLink}
                >
                  Contact
                </a>
                <Link href="/login" className={styles.navLoginBtn}>
                  <span>Login</span>
                  <ArrowRight size={16} />
                </Link>
              </nav>

              <button
                type="button"
                className={styles.mobileMenuBtn}
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <nav className={styles.mobileMenuDrawer} aria-label="Mobile Navigation">
              <a
                href="#home"
                onClick={(e) => handleAnchorClick(e, 'home')}
                className={styles.mobileMenuLink}
              >
                Home
              </a>
              <a
                href="#features"
                onClick={(e) => handleAnchorClick(e, 'features')}
                className={styles.mobileMenuLink}
              >
                Features
              </a>
              <a
                href="#solutions"
                onClick={(e) => handleAnchorClick(e, 'solutions')}
                className={styles.mobileMenuLink}
              >
                Solutions
              </a>
              <a
                href="#about"
                onClick={(e) => handleAnchorClick(e, 'about')}
                className={styles.mobileMenuLink}
              >
                About
              </a>
              <a
                href="#contact"
                onClick={(e) => handleAnchorClick(e, 'contact')}
                className={styles.mobileMenuLink}
              >
                Contact
              </a>
              <Link
                href="/login"
                className={styles.navLoginBtn}
                style={{ marginLeft: 0, marginTop: '0.5rem', width: '100%' }}
                onClick={() => setMobileMenuOpen(false)}
              >
                <span>Login</span>
                <ArrowRight size={16} />
              </Link>
            </nav>
          )}
        </header>
      </div>

      <main>
        {/* ====================================================================
            SECTION 2: FULL-WIDTH INDUSTRIAL HERO BANNER WITH OVERLAID BOX
            ==================================================================== */}
        <section id="home" className={styles.heroBanner}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/hero-industrial-plant.jpg"
            alt="Modern industrial heavy steel manufacturing and precision CNC machining facility"
            className={styles.heroBgImg}
          />
          <div className={styles.heroBgOverlay} />

          <div className={styles.container}>
            <div className={styles.heroContentRow}>
              <div className={styles.heroOverlayBoxWrap}>
                <div className={styles.heroOverlayCornerAccent} aria-hidden="true" />
                <div className={styles.heroOverlayCard}>
                  <div className={styles.heroBadge}>
                    <span>SMART INDUSTRIAL PLANNING</span>
                  </div>

                  <h1 className={styles.heroHeading}>
                    Plan Smarter.{' '}
                    <span className={styles.heroHeadingAccent}>
                      Produce Better.
                    </span>
                  </h1>

                  <p className={styles.heroSubtitle}>
                    A unified platform to manage production capacity, workforce
                    allocation, project planning and operational performance.
                  </p>

                  <div className={styles.heroActions}>
                    <Link href="/login" className={styles.primaryCtaBtn}>
                      <span>Get Started</span>
                      <ArrowRight size={17} />
                    </Link>

                    <a
                      href="#features"
                      onClick={(e) => handleAnchorClick(e, 'features')}
                      className={styles.secondaryCtaBtn}
                    >
                      <span>Explore Platform</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ====================================================================
            SECTION 3: FEATURES / WHY CHOOSE US SPLIT SECTION
            ==================================================================== */}
        <section id="features" className={styles.featuresSection}>
          <div className={styles.container}>
            <div className={styles.featuresSplitGrid}>
              <div>
                <span className={styles.sectionEyebrowPlain}>FEATURES</span>
                <h2 className={styles.featuresHeading}>
                  Everything You Need to Plan Better
                </h2>

                <div className={styles.featuresList}>
                  {PLATFORM_FEATURES.map((feature) => {
                    const Icon = feature.icon;
                    return (
                      <div key={feature.title} className={styles.featureListItem}>
                        <div className={styles.featureCircleIcon}>
                          <Icon size={21} />
                        </div>
                        <div>
                          <h3 className={styles.featureItemTitle}>
                            {feature.title}
                          </h3>
                          <p className={styles.featureItemDesc}>
                            {feature.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className={styles.featuresImageWrap}>
                <div className={styles.featuresOrangeBackdrop} aria-hidden="true" />
                <div className={styles.featuresImageFrame}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/features-steel-plant.jpg"
                    alt="SMS Group steelmaking and heavy industrial manufacturing facility"
                    className={styles.featuresImage}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ====================================================================
            SECTION 4: VISUAL PRODUCT SHOWCASE
            ==================================================================== */}
        <section id="solutions" className={styles.sectionLight}>
          <div className={styles.container}>
            <div className={styles.sectionHeaderCenter}>
              <span className={styles.sectionEyebrow}>Platform Showcase</span>
              <h2 className={styles.sectionTitle}>
                Complete Visibility. Better Decisions.
              </h2>
              <p className={styles.sectionSubtitle}>
                Unified capacity utilization charts, department load tracking,
                and project schedules in one workspace.
              </p>
            </div>

            <div className={styles.showcaseFrame}>
              <div className={styles.showcaseTopBar}>
                <div className={styles.windowDots} aria-hidden="true">
                  <span className={styles.windowDot} />
                  <span className={styles.windowDot} />
                  <span className={styles.windowDot} />
                </div>
                <span className={styles.showcaseAppTitle}>
                  SMS Group — Capacity Planning Workspace
                </span>
                <span className={styles.showcaseSampleTag}>
                  Illustrative Preview
                </span>
              </div>

              <div className={styles.showcaseBody}>
                {/* Monthly Capacity Chart + Department Breakdown */}
                <div className={styles.showcaseMainGrid}>
                  <div className={styles.showcasePanel}>
                    <div className={styles.showcasePanelHeader}>
                      <span className={styles.showcasePanelTitle}>
                        Monthly Production Capacity Utilization
                      </span>
                      <span className={styles.showcaseSampleTag}>
                        12-Month View
                      </span>
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/showcase-capacity-chart.png"
                      alt="SMS Group monthly production capacity utilization and department load chart"
                      className={styles.showcaseChartImg}
                    />
                  </div>

                  <div className={styles.showcasePanel}>
                    <div className={styles.showcasePanelHeader}>
                      <span className={styles.showcasePanelTitle}>
                        Department Breakdown
                      </span>
                      <span className={styles.showcaseSampleTag}>5 Shops</span>
                    </div>
                    <div className={styles.deptList}>
                      {SAMPLE_DEPARTMENTS.map((dept) => (
                        <div key={dept.name}>
                          <div className={styles.deptRowHeader}>
                            <span>{dept.name}</span>
                            <span className={styles.deptRowPct}>
                              {dept.utilization}%
                            </span>
                          </div>
                          <div className={styles.deptBarBg}>
                            <div
                              className={styles.deptBarFill}
                              style={{ width: `${dept.utilization}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Project Planning Table Preview */}
                <div className={styles.showcasePanel}>
                  <div className={styles.showcasePanelHeader}>
                    <span className={styles.showcasePanelTitle}>
                      Project Planning Schedule Preview
                    </span>
                    <span className={styles.showcaseSampleTag}>
                      Sample Records
                    </span>
                  </div>
                  <div className={styles.showcaseTableWrap}>
                    <table className={styles.showcaseTable}>
                      <thead>
                        <tr>
                          <th>WBS No.</th>
                          <th>Project / Customer</th>
                          <th>Equipment</th>
                          <th>Target CDD</th>
                          <th>Planned Hours</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {SAMPLE_PROJECTS.map((proj) => (
                          <tr key={proj.wbs}>
                            <td style={{ fontWeight: 700, color: '#EA580C' }}>
                              {proj.wbs}
                            </td>
                            <td style={{ fontWeight: 700, color: '#0F172A' }}>
                              {proj.customer}
                            </td>
                            <td>{proj.equipment}</td>
                            <td>{proj.cdd}</td>
                            <td style={{ fontWeight: 700 }}>{proj.hours}</td>
                            <td>
                              <span className={styles.statusPill}>
                                {proj.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ====================================================================
            SECTION 5: HOW IT WORKS (3-STEP WORKFLOW)
            ==================================================================== */}
        <section className={styles.sectionWhite}>
          <div className={styles.container}>
            <div className={styles.sectionHeaderCenter}>
              <span className={styles.sectionEyebrow}>Simple Workflow</span>
              <h2 className={styles.sectionTitle}>How It Works</h2>
              <p className={styles.sectionSubtitle}>
                From incoming project schedules to live utilization monitoring in
                three structured steps.
              </p>
            </div>

            <div className={styles.workflowGrid}>
              <div className={styles.workflowConnector} aria-hidden="true" />
              {WORKFLOW_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className={styles.workflowStepCard}>
                    <div className={styles.stepNumberCircle}>
                      <Icon size={26} />
                    </div>
                    <div className={styles.stepTag}>{item.step}</div>
                    <h3 className={styles.stepTitle}>{item.title}</h3>
                    <p className={styles.stepDesc}>{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ====================================================================
            SECTION 6: BENEFITS SECTION
            ==================================================================== */}
        <section id="about" className={styles.sectionLight}>
          <div className={styles.container}>
            <div className={styles.sectionHeaderCenter}>
              <span className={styles.sectionEyebrow}>Operational Impact</span>
              <h2 className={styles.sectionTitle}>
                Built for Modern Industrial Operations
              </h2>
              <p className={styles.sectionSubtitle}>
                Designed around real-world heavy fabrication, machining, and
                plant engineering workflows.
              </p>
            </div>

            <div className={styles.benefitsGrid}>
              {PLATFORM_BENEFITS.map((benefit) => {
                const Icon = benefit.icon;
                return (
                  <div key={benefit.title} className={styles.benefitCard}>
                    <div className={styles.benefitIconLarge}>
                      <Icon size={26} />
                    </div>
                    <h3 className={styles.benefitTitle}>{benefit.title}</h3>
                    <p className={styles.benefitDesc}>{benefit.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ====================================================================
            SECTION 7: CALL-TO-ACTION SECTION
            ==================================================================== */}
        <section className={styles.ctaSection}>
          <div className={styles.container}>
            <div className={styles.ctaInner}>
              <h2 className={styles.ctaHeading}>
                Ready to Plan Your Next Production Cycle?
              </h2>
              <p className={styles.ctaSubtext}>
                Bring production planning, project visibility and capacity
                management together.
              </p>
              <Link href="/login" className={styles.ctaAccessBtn}>
                <span>Access Platform</span>
                <ArrowRight size={19} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* ====================================================================
          SECTION 8: FOOTER
          ==================================================================== */}
      <footer id="contact" className={styles.footer}>
        <div className={styles.container}>
          <div className={styles.footerGrid}>
            <div>
              <div className={styles.footerBrandRow}>
                <SmsGroupLogo height={28} textColor="#0F2942" />
                <span className={styles.brandDivider} aria-hidden="true" />
                <span className={styles.brandProduct}>Capacity Planning</span>
              </div>
              <p className={styles.footerDesc}>
                An intelligent enterprise platform for production capacity
                planning, project scheduling, resource allocation, and
                operational analytics.
              </p>
            </div>

            <div>
              <h4 className={styles.footerHeading}>Quick Links</h4>
              <div className={styles.footerLinksList}>
                <a
                  href="#home"
                  onClick={(e) => handleAnchorClick(e, 'home')}
                  className={styles.footerLink}
                >
                  Home
                </a>
                <a
                  href="#features"
                  onClick={(e) => handleAnchorClick(e, 'features')}
                  className={styles.footerLink}
                >
                  Features
                </a>
                <a
                  href="#solutions"
                  onClick={(e) => handleAnchorClick(e, 'solutions')}
                  className={styles.footerLink}
                >
                  Solutions
                </a>
                <a
                  href="#about"
                  onClick={(e) => handleAnchorClick(e, 'about')}
                  className={styles.footerLink}
                >
                  About
                </a>
                <Link href="/login" className={styles.footerLink}>
                  Platform Login
                </Link>
              </div>
            </div>

            <div>
              <h4 className={styles.footerHeading}>Enterprise Portal</h4>
              <p className={styles.footerPortalInfo}>
                SMS Group Enterprise Plant — Bhubaneswar Operations.
                Authorized access for plant managers and production planners.
              </p>
              <Link
                href="/login"
                className={styles.navLoginBtn}
                style={{ marginLeft: 0 }}
              >
                <ShieldCheck size={16} />
                <span>Sign In to Portal</span>
              </Link>
            </div>
          </div>

          <div className={styles.footerBottom}>
            <span>
              &copy; {new Date().getFullYear()} SMS Group. Capacity Planning
              Platform.
            </span>
            <span>SMS Group Enterprise Operations</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
