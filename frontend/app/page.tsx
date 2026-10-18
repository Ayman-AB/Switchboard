import { ArrowRight, Settings } from "lucide-react";
import Link from "next/link";
import { CopyCodeButton } from "@/components/copy-code-button";
import { PublicHeader } from "@/components/public-header";
import { SiteFooter } from "@/components/site-footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
//hhhhhhhhhhhhhhhhhhhhhhh
const evaluateSnippet = `// Ask Switchboard what this user should see
const result = await switchboard.evaluate({
  flag: "new-checkout",
  user: {
    id: "usr_1098",
    country: "US"
  }
})

// → { variant: "on", reason: "rollout" }`;

const steps = [
  ["01", "Create a flag", "Name the feature and choose a safe fallback experience."],
  ["02", "Connect your app", "Add one API key and a small evaluate call to your code."],
  ["03", "Control it live", "Turn it on, roll it out gradually, or pause it instantly."],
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
          <p>One decisive control plane for every feature, rollout, and fallback in your product.</p>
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
              <span className="preview-percent">25% rollout</span>
              <Switch defaultChecked aria-label="New checkout" />
            </div>
            <div className="preview-row">
              <div>
                <b>Order tracking</b>
                <small>Live delivery map</small>
              </div>
              <Badge>OFF</Badge>
              <span className="preview-percent">0% rollout</span>
              <Switch aria-label="Order tracking" />
            </div>
            <div className="preview-row">
              <div>
                <b>Checkout</b>
                <small>Scheduled maintenance</small>
              </div>
              <Badge variant="warning">MAINTENANCE</Badge>
              <span className="preview-percent">All users</span>
              <Switch aria-label="Checkout" />
            </div>
          </div>
        </section>

        <section className="problem-section">
          <div className="eyebrow">Built for the moment things change</div>
          <h2>One switch. Two experiences. Zero redeploys.</h2>
          <p>
            Move every user from checkout to a clear maintenance experience in seconds—then bring them
            back when you are ready.
          </p>
          <div className="experience-comparison">
            <div className="experience-window">
              <div className="window-bar">
                <span />
                <span />
                <span />
                <b>northstar.com/checkout</b>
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
                <b>northstar.com/checkout</b>
              </div>
              <div className="maintenance-demo">
                <span className="demo-tag">SAFE FALLBACK</span>
                <div className="maintenance-mark">
                  <Settings size={32} strokeWidth={1.5} />
                </div>
                <h3>We&apos;ll be right back.</h3>
                <p>Checkout is undergoing scheduled maintenance. No action is needed.</p>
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
              Evaluate any flag with user context. Get a stable decision in milliseconds, with a safe
              fallback built in.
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
                <span className="code-muted">{"// Ask Switchboard what this user should see"}</span>
                {"\n"}
                <span className="code-warm">const</span> result = <span className="code-warm">await</span>{" "}
                switchboard.evaluate({"{"}
                {"\n  "}flag: <span className="code-string">&quot;new-checkout&quot;</span>,{"\n  "}user:{" "}
                {"{"}
                {"\n    "}id: <span className="code-string">&quot;usr_1098&quot;</span>,{"\n    "}country:{" "}
                <span className="code-string">&quot;US&quot;</span>
                {"\n  }"}
                {"\n}"}{")"}
                {"\n\n"}
                <span className="code-muted">{'// → { variant: "on", reason: "rollout" }'}</span>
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
