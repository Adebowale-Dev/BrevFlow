import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowUpRight,
  ArrowRight,
  ArrowDown,
  Boxes,
  Warehouse,
  Users,
  ScanBarcode,
} from 'lucide-react';
import styles from './landing.module.css';

export const metadata = {
  title: 'BevFlow | Beverage inventory and distribution',
  description:
    'Manage beverage stock, transfers and expiry dates across branches and warehouses with BevFlow.',
};
const tools = [
  {
    icon: Boxes,
    title: 'Stock by lot',
    copy: 'Check what’s available, reserved or in transit before you promise a customer a delivery.',
  },
  {
    icon: Warehouse,
    title: 'Warehouse transfers',
    copy: 'Move stock between warehouses and follow each transfer from dispatch to receipt.',
  },
  {
    icon: Users,
    title: 'Team access',
    copy: 'Give each person access to their branches and keep a record of who changed what.',
  },
];
const steps = [
  [
    'Find the right pack',
    'Choose a drink by size, packaging or barcode. Check which warehouse has enough to spare.',
  ],
  [
    'Check the dates',
    'Review lots that expire within 30 days and decide which stock to move first.',
  ],
  [
    'Follow the transfer',
    'Record what leaves one warehouse and confirm what arrives at the next.',
  ],
];
export default function Home() {
  return (
    <div className={styles.site} id="top">
      <header>
        <a className="brand" href="#top" aria-label="BevFlow home">
          <span className="brand-mark">b.</span>BevFlow
        </a>
        <nav aria-label="Page sections">
          <a href="#features">Features</a>
          <a href="#workflow">How it works</a>
        </nav>
        <Link className={styles.pill} href="/login">
          Sign in <ArrowUpRight size={17} />
        </Link>
      </header>
      <main>
        <section className={styles.hero}>
          <div>
            <p className={styles.kicker}>
              <ScanBarcode size={19} />
              Beverage distribution
            </p>
            <h1>
              Every bottle.
              <br />
              <em>Every branch.</em>
            </h1>
            <p className={styles.lead}>
              Know what’s in stock, what’s running low and what needs to move
              next across all your warehouses.
            </p>
            <div className={styles.actions}>
              <Link className={styles.pill} href="/dashboard">
                Open workspace <ArrowRight size={18} />
              </Link>
              <a href="#workflow">
                How it works <ArrowDown size={16} />
              </a>
            </div>
          </div>
          <Image
            src="/bevflow-crate.png"
            width={1254}
            height={1254}
            sizes="(max-width: 760px) 92vw, 46vw"
            preload
            alt="A green BevFlow crate filled with chilled glass bottles of orange soda, lime soda and water"
          />
        </section>
        <section
          id="features"
          className={styles.features}
          aria-label="Features"
        >
          {tools.map(({ icon: Icon, title, copy }) => (
            <article key={title}>
              <Icon size={27} />
              <h2>{title}</h2>
              <p>{copy}</p>
            </article>
          ))}
        </section>
        <section id="workflow" className={styles.flow}>
          <div>
            <p className={styles.kicker}>How it works</p>
            <h2>One branch is running low. What now?</h2>
          </div>
          <ol>
            {steps.map(([title, copy], index) => (
              <li key={title}>
                <span>0{index + 1}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <footer>
        <strong>© {new Date().getFullYear()} BevFlow</strong>
        <a href="#top">Back to top ↑</a>
      </footer>
    </div>
  );
}
