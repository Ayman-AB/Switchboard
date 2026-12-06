import { ArrowRight, Flag, FolderKanban, History, KeyRound, Settings, Wrench, Zap } from "lucide-react";
import Link from "next/link";
import { CopyCodeButton } from "@/components/copy-code-button";
import { PublicHeader } from "@/components/public-header";
import { SiteFooter } from "@/components/site-footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import "./globals.css";
import "./landing.css";

const evaluateSnippet = `// Ask Switchboard what this user should see
const res = await fetch(API + "/evaluate", {
  method: "POST",
  headers: {
    Authorization: "Bearer " + KEY,
    "Content-Type": "application/json"
  },
  body: JSON.stringify({ flag: "new-checkout", user: { country: "US" } })
});
const { variant, message } = await res.json();

// → { variant: "ON", message: "Flag is enabled" }`;

const features = [
  [FolderKanban, "Projects and environments", "Group flags by application. Every project comes with its own Dev and Prod environments."],
  [Flag, "Flags per environment", "Create, edit and delete flags. ON, OFF or MAINTENANCE is set separately in Dev and in Prod."],
  [Wrench, "Maintenance mode", "Disable a feature with a custom message and a return time, and show a clear maintenance page."],
  [History, "Change history", "See who created, enabled, disabled or deleted a flag, and when it happened."],
  [KeyRound, "API keys", "One key per environment. A key is shown once and stored hashed on the server."],
  [Zap, "Evaluate API", "One POST call returns ON, OFF or MAINTENANCE, together with a message for your users."],
] as const;

const steps = [
  ["01", "Create a project", "Dev and Prod environments are created for you automatically."],
  ["02", "Create a flag", "It starts OFF. Turn it ON, or set a maintenance message, in each environment."],
  ["03", "Connect your app", "Create an API key, then call POST /evaluate from your code."],
] as const;

export default function HomePage() {
  return (
    <div className="public-page">
      <PublicHeader />
      <main>
        <section className="hero">
          <Badge variant="accent">Feature control without the deploy</Badge>
          <h1>
            Control what ships. <em>Instantly.</em>
          </h1>
          <p>
            Turn features on, off, or into maintenance in each environment, and change them live without redeploying
            your app.
          </p>
          <div className="hero-actions">
            <Button size="lg" asChild>
              <Link href="/projects">
                Open the dashboard
                <ArrowRight size={18} strokeWidth={1.5} />
              </Link>
            </Button>
            <Button variant="link" asChild>
              <Link href="/docs">Read the documentation</Link>
            </Button>
          </div>
          <div className="hero-stats">
            <span>Dev and Prod environments</span>
            <span>ON · OFF · Maintenance</span>
            <span>History of every change</span>
          </div>
          <div className="product-preview">
            <div className="preview-top">
              <span />
              <span />
              <span />
              <strong>Production flags</strong>
            </div>
            <div className="preview-row">
              <div>
                <b>New checkout</b>
                <small>Updated payment experience</small>
              </div>
              <Badge variant="success">ON</Badge>
              <span className="preview-percent">Live in Production</span>
              <Switch defaultChecked aria-label="New checkout" />
            </div>
            <div className="preview-row">
              <div>
                <b>Order tracking</b>
                <small>Live delivery map</small>
              </div>
              <Badge>OFF</Badge>
              <span className="preview-percent">Not live</span>
              <Switch aria-label="Order tracking" />
            </div>
            <div className="preview-row">
              <div>
                <b>Checkout</b>
                <small>Scheduled maintenance</small>
              </div>
              <Badge variant="warning">MAINTENANCE</Badge>
              <span className="preview-percent">Custom message shown</span>
              <Switch aria-label="Checkout" />
            </div>
          </div>
        </section>

        <section className="features-section">
          <div className="eyebrow">What you get</div>
          <h2>Everything you need to ship safely</h2>
          <p>Create flags, pick an environment, flip a switch. Switchboard keeps feature control simple.</p>
          <div className="feature-grid">
            {features.map(([Icon, title, text]) => (
              <div className="feature-card" key={title}>
                <div className="feature-icon">
                  <Icon size={22} strokeWidth={1.5} />
                </div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="problem-section">
          <div className="eyebrow">Built for the moment things change</div>
          <h2>One switch. Two experiences. Zero redeploys.</h2>
          <p>
            Move every user from checkout to a clear maintenance experience in seconds, then bring them back when you
            are ready.
          </p>
          <div className="experience-comparison">
            <div className="experience-window">
              <div className="window-bar">
                <span />
                <span />
                <span />
                <b>yourshop.com/checkout</b>
              </div>
              <div className="checkout-demo">
                <span className="demo-tag">NORMAL EXPERIENCE</span>
                <h3>Complete your order</h3>
                <div className="checkout-lines">
                  <i />
                  <i />
                  <i />
                </div>
                <div className="checkout-total">
                  <span>Total</span>
                  <b>$184.00</b>
                </div>
                <button type="button">Pay now</button>
              </div>
            </div>
            <div className="switch-moment">
              <span>One switch</span>
              <ArrowRight size={28} strokeWidth={1.5} />
            </div>
            <div className="experience-window">
              <div className="window-bar">
                <span />
                <span />
                <span />
                <b>yourshop.com/checkout</b>
              </div>
              <div className="maintenance-demo">
                <span className="demo-tag">MAINTENANCE MODE</span>
                <div className="maintenance-mark">
                  <Settings size={32} strokeWidth={1.5} />
                </div>
                <h3>We&apos;ll be right back.</h3>
                <p>Your own message appears here, written from the dashboard.</p>
                <small>Expected back at 11:30 PM</small>
              </div>
            </div>
          </div>
        </section>

        <section className="steps-section">
          <div className="eyebrow">How it works</div>
          <h2>From setup to control in three steps</h2>
          <div className="step-grid">
            {steps.map(([n, title, text]) => (
              <div className="step" key={n}>
                <span>{n}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="code-section">
          <div className="code-intro">
            <div className="eyebrow">One clean API</div>
            <h2>
              Your app asks.
              <br />
              Switchboard answers.
            </h2>
            <p>
              Call POST /evaluate with your API key and the flag name. You get ON, OFF or MAINTENANCE, plus a message,
              so your app always has a safe fallback.
            </p>
            <Button variant="outline" size="lg" className="h-[52px]" asChild>
              <Link href="/docs">
                Explore the API
                <ArrowRight size={18} strokeWidth={1.5} />
              </Link>
            </Button>
          </div>
          <div className="hero-code">
            <div className="code-top">
              <span>evaluate.ts</span>
              <CopyCodeButton value={evaluateSnippet} />
            </div>
            <pre>
              <code>
                {evaluateSnippet.split("\n").map((line, i) => (
                  <span key={i} className={line.trim().startsWith("//") ? "code-muted" : undefined}>
                    {line + "\n"}
                  </span>
                ))}
              </code>
            </pre>
          </div>
        </section>

        <section className="cta">
          <h2>Make every release reversible.</h2>
          <p>Start controlling features in minutes.</p>
          <Button variant="inverse" size="lg" asChild>
            <Link href="/projects">
              Open dashboard
              <ArrowRight size={18} strokeWidth={1.5} />
            </Link>
          </Button>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}