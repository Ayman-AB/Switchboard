"use client";

import { useEffect, useState, type FormEvent } from "react";

type Variant = "ON" | "OFF" | "MAINTENANCE";
type View =
  | "loading"
  | "verification"
  | "shop"
  | "cart"
  | "checkout"
  | "success"
  | "blocked"
  | "maintenance";
type Visitor = { name: string; country: string; city: string; userId: string };
type Product = {
  id: number;
  name: string;
  description: string;
  price: number;
  icon: string;
};
type Evaluation = {
  variant: Variant | null;
  message: string;
  ok: boolean;
};

function isVisitor(value: unknown): value is Visitor {
  if (!value || typeof value !== "object") return false;
  const profile = value as Record<string, unknown>;
  return ["name", "country", "city", "userId"].every((key) => typeof profile[key] === "string");
}

const PRODUCTS: Product[] = [
  { id: 1, name: "Casque Bluetooth", price: 349, icon: "🎧", description: "Réduction de bruit, 30 h d'autonomie" },
  { id: 2, name: "Montre connectée", price: 799, icon: "⌚", description: "Suivi sportif et notifications" },
  { id: 3, name: "Enceinte portable", price: 259, icon: "🔊", description: "Étanche, son 360°" },
  { id: 4, name: "Clavier mécanique", price: 429, icon: "⌨️", description: "Rétroéclairé, switchs silencieux" },
  { id: 5, name: "Webcam HD", price: 219, icon: "📷", description: "Full HD avec micro intégré" },
  { id: 6, name: "Batterie externe", price: 149, icon: "🔋", description: "20 000 mAh, charge rapide" },
];

function isCart(value: unknown): value is Record<number, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return Object.entries(value).every(
    ([id, quantity]) =>
      PRODUCTS.some((product) => String(product.id) === id) &&
      Number.isInteger(quantity) &&
      Number(quantity) > 0,
  );
}

const FLAG_HOME = "shop-home";
const FLAG_CHECKOUT = "shop-checkout";
const FLAG_PROMO = "promo-banner";
const FLAG_ORDER_RULES = "order-rules";
const VISITOR_STORAGE_KEY = "monshop-visitor";
const CART_STORAGE_KEY = "monshop-cart";

async function evaluate(flag: string, user: Record<string, string>): Promise<Evaluation> {
  try {
    const response = await fetch("/api/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ flag, user }),
    });
    const data = (await response.json()) as {
      variant?: unknown;
      message?: unknown;
      error?: unknown;
    };
    const variant =
      data.variant === "ON" || data.variant === "OFF" || data.variant === "MAINTENANCE"
        ? data.variant
        : null;

    if (!response.ok || !variant) {
      return {
        variant: null,
        message:
          typeof data.error === "string"
            ? data.error
            : typeof data.message === "string"
              ? data.message
              : `Évaluation impossible (HTTP ${response.status}).`,
        ok: false,
      };
    }

    return {
      variant,
      message: typeof data.message === "string" ? data.message : "",
      ok: true,
    };
  } catch {
    return {
      variant: null,
      message: "Switchboard est momentanément injoignable.",
      ok: false,
    };
  }
}

function visitorAttributes(visitor: Visitor): Record<string, string> {
  return {
    userId: visitor.userId,
    name: visitor.name,
    country: visitor.country,
    city: visitor.city,
  };
}

function formatPrice(amount: number): string {
  return `${amount.toFixed(2).replace(".", ",")} DH`;
}

export default function Home() {
  const [view, setView] = useState<View>("loading");
  const [visitor, setVisitor] = useState<Visitor | null>(null);
  const [cart, setCart] = useState<Record<number, number>>({});
  const [promoEnabled, setPromoEnabled] = useState(false);
  const [warning, setWarning] = useState("");
  const [refusal, setRefusal] = useState("");
  const [pageName, setPageName] = useState("Accueil");
  const [maintenanceMessage, setMaintenanceMessage] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [orderTotal, setOrderTotal] = useState(0);
  const [checkoutName, setCheckoutName] = useState("");

  const cartCount = Object.values(cart).reduce((total, quantity) => total + quantity, 0);
  const cartTotal = PRODUCTS.reduce(
    (total, product) => total + product.price * (cart[product.id] ?? 0),
    0,
  );

  function saveCart(nextCart: Record<number, number>) {
    setCart(nextCart);
    sessionStorage.setItem(CART_STORAGE_KEY, JSON.stringify(nextCart));
  }

  function showHome(profile: Visitor, home: Evaluation) {
    setPageName("Accueil");

    if (home.ok && home.variant === "OFF") {
      setView("blocked");
      return;
    }
    if (home.ok && home.variant === "MAINTENANCE") {
      setMaintenanceMessage(home.message);
      setView("maintenance");
      return;
    }

    if (!home.ok) setWarning(home.message);
    setView("shop");

    // The optional banner never delays the product page.
    void evaluate(FLAG_PROMO, visitorAttributes(profile)).then((promo) => {
      if (promo.ok) setPromoEnabled(promo.variant === "ON");
      else setWarning((current) => current || promo.message);
    });
  }

  async function openShop(profile: Visitor) {
    setView("loading");
    const home = await evaluate(FLAG_HOME, visitorAttributes(profile));
    showHome(profile, home);
  }

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      const savedVisitor = sessionStorage.getItem(VISITOR_STORAGE_KEY);
      const savedCart = sessionStorage.getItem(CART_STORAGE_KEY);

      if (savedCart) {
        try {
          const parsed: unknown = JSON.parse(savedCart);
          if (!isCart(parsed)) throw new Error("Invalid saved cart");
          setCart(parsed);
        } catch {
          sessionStorage.removeItem(CART_STORAGE_KEY);
        }
      }

      if (!savedVisitor) {
        setView("verification");
        return;
      }

      try {
        const profile: unknown = JSON.parse(savedVisitor);
        if (!isVisitor(profile)) throw new Error("Invalid saved visitor");
        setVisitor(profile);
        const home = await evaluate(FLAG_HOME, visitorAttributes(profile));
        if (!cancelled) showHome(profile, home);
      } catch {
        sessionStorage.removeItem(VISITOR_STORAGE_KEY);
        if (!cancelled) setView("verification");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleVerification(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const country = String(form.get("country") ?? "").trim();
    const city = String(form.get("city") ?? "").trim();
    const ruleUser = Object.fromEntries(
      Object.entries({ name, country, city }).filter(([, value]) => value !== ""),
    );
    const profile: Visitor = {
      name,
      country,
      city,
      userId: `visiteur-${Math.random().toString(36).slice(2, 8)}`,
    };

    setView("loading");
    setRefusal("");
    const [result, home] = await Promise.all([
      evaluate(FLAG_ORDER_RULES, ruleUser),
      evaluate(FLAG_HOME, visitorAttributes(profile)),
    ]);
    if (!result.ok || result.variant !== "ON") {
      setRefusal(
        result.ok
          ? result.variant === "MAINTENANCE"
            ? `Vérification en maintenance : ${result.message}`
            : `Vos informations ne permettent pas d'accéder à la boutique. Raison : ${result.message}`
          : `Vérification impossible : ${result.message}`,
      );
      setView("verification");
      return;
    }

    sessionStorage.setItem(VISITOR_STORAGE_KEY, JSON.stringify(profile));
    setVisitor(profile);
    showHome(profile, home);
  }

  function addToCart(productId: number) {
    saveCart({ ...cart, [productId]: (cart[productId] ?? 0) + 1 });
  }

  function removeFromCart(productId: number) {
    const nextCart = { ...cart };
    delete nextCart[productId];
    saveCart(nextCart);
  }

  async function goToCheckout() {
    if (!visitor) return;
    setView("loading");
    setPageName("Paiement");
    const result = await evaluate(FLAG_CHECKOUT, visitorAttributes(visitor));

    if (result.ok && result.variant === "OFF") {
      setView("blocked");
    } else if (result.ok && result.variant === "MAINTENANCE") {
      setMaintenanceMessage(result.message);
      setView("maintenance");
    } else {
      if (!result.ok) setWarning(result.message);
      setView("checkout");
    }
  }

  function completeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setCheckoutName(String(form.get("name") ?? visitor?.name ?? ""));
    setOrderTotal(cartTotal);
    setOrderNumber(String(Math.floor(10000 + Math.random() * 90000)));
    saveCart({});
    setView("success");
  }

  function changeVisitor() {
    sessionStorage.removeItem(VISITOR_STORAGE_KEY);
    sessionStorage.removeItem(CART_STORAGE_KEY);
    setVisitor(null);
    setCart({});
    setPromoEnabled(false);
    setWarning("");
    setView("verification");
  }

  if (view === "loading") {
    return (
      <main className="loading-screen" aria-live="polite">
        <div className="spinner" />
        <h1>Un instant…</h1>
        <p>Nous vérifions l&apos;accès à la boutique.</p>
      </main>
    );
  }

  return (
    <>
      <header className="site-header">
        <a className="brand" href="#" onClick={(event) => {
          event.preventDefault();
          if (visitor) void openShop(visitor);
          else setView("verification");
        }}>
          <span aria-hidden="true">🛍️</span> MonShop
        </a>
        {visitor && (
          <nav aria-label="Navigation principale">
            <button type="button" onClick={() => void openShop(visitor)}>Produits</button>
            <button type="button" onClick={() => setView("cart")}>Panier <span className="badge">{cartCount}</span></button>
            <span className="who">👤 {visitor.name}{visitor.country ? ` · ${visitor.country}` : ""}</span>
            <button type="button" onClick={changeVisitor}>Changer de client</button>
          </nav>
        )}
      </header>

      {warning && (
        <div className="warn-bar" role="status">
          ⚠️ Switchboard n&apos;a pas répondu correctement ({warning}). La boutique reste accessible.
          <button type="button" aria-label="Fermer le message" onClick={() => setWarning("")}>×</button>
        </div>
      )}

      <main className="container">
        {view === "verification" && (
          <section className="entry">
            <span className="eyebrow">MONSHOP · BOUTIQUE DÉMO</span>
            <h1>Bienvenue sur MonShop</h1>
            <p className="lead">Pour accéder à la boutique, quelques informations sont vérifiées par Switchboard.</p>
            {refusal && <div className="verdict verdict-no" role="alert"><strong>Vérification</strong><small>{refusal}</small></div>}
            <form className="panel form-panel" onSubmit={handleVerification}>
              <label>Nom du client<input name="name" placeholder="ex. Karim" required /></label>
              <label>Pays<input name="country" placeholder="ex. Morocco" required /></label>
              <label>Ville<input name="city" placeholder="ex. Casa" /></label>
              <button className="btn btn-lg" type="submit">Vérifier et accéder</button>
              <p className="small muted">Aucun compte ni mot de passe n&apos;est créé. C&apos;est une boutique de démonstration.</p>
            </form>
          </section>
        )}

        {view === "shop" && (
          <>
            {promoEnabled && <div className="promo">🔥 <strong>Soldes d&apos;hiver</strong> : -20 % cette semaine et livraison offerte dès 500 DH d&apos;achat.</div>}
            <div className="shop-heading">
              <div><span className="eyebrow">SÉLECTION DU MOMENT</span><h1>Nos produits</h1></div>
              <button className="btn" type="button" onClick={() => setView("cart")}>Voir le panier ({cartCount})</button>
            </div>
            <p className="lead">Ajoutez des articles au panier, puis passez au paiement.</p>
            <section className="grid" aria-label="Produits">
              {PRODUCTS.map((product) => (
                <article className="card" key={product.id}>
                  <div className="product-icon" aria-hidden="true">{product.icon}</div>
                  <h2>{product.name}</h2>
                  <p>{product.description}</p>
                  <div className="price">{formatPrice(product.price)}</div>
                  <button className="btn" type="button" onClick={() => addToCart(product.id)}>Ajouter au panier</button>
                </article>
              ))}
            </section>
          </>
        )}

        {view === "cart" && (
          <section>
            <span className="eyebrow">VOTRE SÉLECTION</span>
            <h1>Votre panier</h1>
            {cartCount === 0 ? (
              <div className="panel empty-cart">
                <p className="lead">Votre panier est vide.</p>
                <button className="btn" type="button" onClick={() => visitor && void openShop(visitor)}>Voir les produits</button>
              </div>
            ) : (
              <div className="panel cart-panel">
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Produit</th><th>Quantité</th><th>Prix</th><th /></tr></thead>
                    <tbody>
                      {PRODUCTS.filter((product) => cart[product.id]).map((product) => (
                        <tr key={product.id}>
                          <td>{product.icon} {product.name}</td>
                          <td>{cart[product.id]}</td>
                          <td>{formatPrice(product.price * cart[product.id])}</td>
                          <td><button className="btn btn-light" type="button" onClick={() => removeFromCart(product.id)}>Retirer</button></td>
                        </tr>
                      ))}
                      <tr><th colSpan={2}>Total</th><th colSpan={2}>{formatPrice(cartTotal)}</th></tr>
                    </tbody>
                  </table>
                </div>
                <div className="button-row">
                  <button className="btn btn-light" type="button" onClick={() => visitor && void openShop(visitor)}>Continuer mes achats</button>
                  <button className="btn" type="button" onClick={() => void goToCheckout()}>Passer au paiement</button>
                </div>
              </div>
            )}
          </section>
        )}

        {view === "checkout" && (
          <>
            <span className="eyebrow">DERNIÈRE ÉTAPE</span>
            <h1>Finaliser la commande</h1>
            <div className="checkout-layout">
              <form className="panel" onSubmit={completeOrder}>
                <h2>1. Vos informations</h2>
                <div className="row">
                  <label>Nom complet<input name="name" required defaultValue={visitor?.name} /></label>
                  <label>E-mail<input type="email" name="email" required /></label>
                </div>
                <label>Adresse de livraison<input name="address" required /></label>
                <h2>2. Paiement</h2>
                <div className="pay-options">
                  <label className="pay"><input type="radio" name="pay" value="card" defaultChecked /> 💳 Carte bancaire</label>
                  <label className="pay"><input type="radio" name="pay" value="cash" /> 💵 Paiement à la livraison</label>
                </div>
                <button className="btn btn-lg" type="submit">Confirmer la commande · {formatPrice(cartTotal)}</button>
                <p className="small muted">Démonstration : aucune donnée bancaire n&apos;est demandée ni enregistrée.</p>
              </form>
              <aside className="panel">
                <h2>Récapitulatif</h2>
                {PRODUCTS.filter((product) => cart[product.id]).map((product) => (
                  <div className="summary-row" key={product.id}>
                    <span>{product.icon} {product.name} × {cart[product.id]}</span>
                    <strong>{formatPrice(product.price * cart[product.id])}</strong>
                  </div>
                ))}
                <div className="summary-total"><strong>Total</strong><strong>{formatPrice(cartTotal)}</strong></div>
              </aside>
            </div>
          </>
        )}

        {view === "success" && (
          <section className="maintenance">
            <div className="success-icon" aria-hidden="true">✅</div>
            <h1>Merci{checkoutName ? ` ${checkoutName}` : ""} !</h1>
            <p className="lead">Votre commande n°{orderNumber} de {formatPrice(orderTotal)} est confirmée.</p>
            <button className="btn" type="button" onClick={() => visitor && void openShop(visitor)}>Retour à la boutique</button>
          </section>
        )}

        {view === "blocked" && (
          <section className="maintenance">
            <div className="success-icon" aria-hidden="true">🚫</div>
            <h1>Page désactivée</h1>
            <p className="lead">La page « {pageName} » est désactivée pour le moment.</p>
            <button className="btn" type="button" onClick={() => window.location.reload()}>Actualiser la page</button>
          </section>
        )}

        {view === "maintenance" && (
          <section className="maintenance">
            <div className="success-icon" aria-hidden="true">🛠️</div>
            <h1>{pageName} en maintenance</h1>
            <p className="lead">Nous revenons très vite.</p>
            {maintenanceMessage && <p className="maintenance-message">{maintenanceMessage}</p>}
            <button className="btn" type="button" onClick={() => window.location.reload()}>Actualiser la page</button>
          </section>
        )}
      </main>

      <footer className="site-footer">MonShop · Boutique de démonstration · Switchboard contrôle les accès et les expériences.</footer>
    </>
  );
}
