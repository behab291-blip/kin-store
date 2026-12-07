
"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase, configured } from "../lib/supabase";

type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category: string;
  image_url: string | null;
  colors: string[];
  sizes: string[];
  stock: number;
  active: boolean;
};

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [filter, setFilter] = useState("all");
  const [cart, setCart] = useState<any[]>([]);
  const [drawer, setDrawer] = useState(false);
  const [chosen, setChosen] = useState<Product | null>(null);
  const [size, setSize] = useState("M");
  const [color, setColor] = useState("Black");
  const [notice, setNotice] = useState("");
  const [checkout, setCheckout] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [governorate, setGovernorate] = useState("القاهرة");
  const [form, setForm] = useState({
    customer_name: "",
    phone: "",
    address: "",
    notes: "",
  });

  useEffect(() => {
    if (configured) {
      supabase
        .from("products")
        .select("*")
        .eq("active", true)
        .order("created_at", { ascending: false })
        .then(({ data }) => setProducts(data || []));
    }
  }, []);

  const shown = useMemo(
    () => products.filter((p) => filter === "all" || p.category === filter),
    [products, filter]
  );

  const subtotal = cart.reduce((s, x) => s + x.price * x.qty, 0);

  const shippingFee =
    governorate === "القاهرة" || governorate === "الجيزة"
      ? 65
      : governorate === "الإسكندرية"
        ? 85
        : 100;

  const total = subtotal + shippingFee;

  function add() {
    if (!chosen) return;

    setCart((c) => {
      const old = c.find(
        (x) => x.id === chosen.id && x.size === size && x.color === color
      );

      return old
        ? c.map((x) =>
            x === old
              ? {
                  ...x,
                  image_url: chosen.image_url || null,
                  qty: x.qty + 1,
                }
              : x
          )
        : [
            ...c,
            {
              ...chosen,
              image_url: chosen.image_url || null,
              size,
              color,
              qty: 1,
            },
          ];
    });

    setChosen(null);
    setNotice("Added to your bag");
    setTimeout(() => setNotice(""), 1800);
  }

  async function order(e: any) {
    e.preventDefault();

    if (!configured) {
      setDone("Connect Supabase first to activate real orders.");
      return;
    }

    if (cart.length === 0) {
      setDone("Your bag is empty.");
      return;
    }

    setBusy(true);
    setDone("");

    try {
      const payload = {
        customer_name: form.customer_name,
        phone: form.phone,
        address: form.address,
        governorate,
        shipping_fee: shippingFee,
        notes: form.notes,

        items: cart.map((x) => ({
          product_id: x.id,
          name: x.name,
          price: x.price,
          image_url: x.image_url || null,
          qty: x.qty,
          size: x.size,
          color: x.color,
        })),

        total,
        payment_method: "cash_on_delivery",
        status: "new",
      };

      const { error } = await supabase.from("orders").insert(payload);

      if (error) {
        setDone("Could not submit order: " + error.message);
        return;
      }

      setCart([]);
      setCheckout(false);
      setDrawer(false);
      setDone("Your order has been received. KIN will contact you to confirm.");
    } catch (err: any) {
      setDone("Could not submit order: " + (err?.message || String(err)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <header className="top">
        <a
          href="/"
          className="brand"
          style={{ textDecoration: "none", color: "inherit" }}
        >
          KIN<span style={{ fontSize: 10, verticalAlign: "top" }}>®</span>
        </a>
        <nav className="nav">
          <a
            className="hide-mobile"
            href="#shop"
            style={{ color: "inherit", textDecoration: "none" }}
          >
            SHOP
          </a>
          <a
            className="hide-mobile"
            href="#about"
            style={{ color: "inherit", textDecoration: "none" }}
          >
            ABOUT
          </a>
          <button className="btn line" onClick={() => setDrawer(true)}>
            BAG ({cart.reduce((s, x) => s + x.qty, 0)})
          </button>
        </nav>
      </header>

      <section className="hero">
        <div className="eyebrow">KIN / STREETWEAR — DROP 001</div>
        <h1>
          WEAR
          <br />
          YOUR
          <br />
          IDENTITY.
        </h1>
        <p>
          Not just clothes. A statement. Discover the KIN collection and make
          every day your own.
        </p>
        <a href="#shop">
          <button className="btn light" style={{ marginTop: 18 }}>
            SHOP THE DROP ↗
          </button>
        </a>
      </section>

      <div
        style={{
          padding: "17px 22px",
          textAlign: "center",
          fontSize: 11,
          fontWeight: 800,
          letterSpacing: 3,
          borderBottom: "1px solid #ddd",
        }}
      >
        BUILT TO STAND OUT　✳　MADE FOR YOUR EVERYDAY　✳　KIN STREETWEAR
      </div>

      <section className="section wrap" id="shop">
        <div className="sectionhead">
          <div>
            <div className="eyebrow" style={{ color: "#777" }}>
              THE COLLECTION
            </div>
            <h2>SHOP ALL.</h2>
          </div>
          <span className="muted">{products.length} PRODUCTS</span>
        </div>

        {!configured && (
          <div className="notice">
            Store preview: connect the database to load your products and
            receive orders.
          </div>
        )}

        <div className="filters">
          {[["all", "ALL"], ["hoodie", "HOODIES"], ["tee", "T-SHIRTS"]].map(
            ([v, l]) => (
              <button
                key={v}
                className={"chip " + (filter === v ? "active" : "")}
                onClick={() => setFilter(v)}
              >
                {l}
              </button>
            )
          )}
        </div>

        {configured && products.length === 0 ? (
          <div className="notice">
            No products yet. Add your first product from the admin dashboard at{" "}
            <b>/admin</b>.
          </div>
        ) : null}

        <div className="grid">
          {shown.map((p) => (
            <article className="card" key={p.id}>
              <div className="photo">
                {p.image_url ? (
                  <img src={p.image_url} alt={p.name} />
                ) : (
                  <div className="placeholder">KIN</div>
                )}
              </div>
              <div className="info">
                <b>{p.name}</b>
                <div className="muted">
                  {p.category === "hoodie" ? "HOODIE" : "T-SHIRT"} ·{" "}
                  {p.description || "KIN Streetwear"}
                </div>
                <div className="row">
                  <div className="price">
                    EGP {Number(p.price).toLocaleString("en-EG")}
                  </div>
                  <button
                    className="btn"
                    onClick={() => {
                      setChosen(p);
                      setSize(p.sizes?.[0] || "M");
                      setColor(p.colors?.[0] || "Black");
                    }}
                  >
                    ADD +
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="about" id="about">
        <div className="eyebrow" style={{ color: "#777" }}>
          THE KIN PHILOSOPHY
        </div>
        <h2>
          LESS NOISE.
          <br />
          MORE IDENTITY.
        </h2>
        <p style={{ color: "#666", fontSize: 14 }}>
          Designed to make a statement. Created to be worn your way.
        </p>
      </section>

      <footer className="footer">
        <div className="brand">KIN®</div>
        <p>
          <small>FIND YOUR STYLE. MAKE IT YOURS.</small>
        </p>
        <small>© {new Date().getFullYear()} KIN. ALL RIGHTS RESERVED.</small>
        <div style={{ marginTop: 18 }}>
          <a href="/admin" style={{ color: "#aaa", fontSize: 11 }}>
            ADMIN LOGIN
          </a>
        </div>
      </footer>

      {notice && (
        <div
          className="notice"
          style={{
            position: "fixed",
            bottom: 15,
            left: "50%",
            transform: "translateX(-50%)",
            background: "#171717",
            color: "white",
            zIndex: 20,
          }}
        >
          {notice}
        </div>
      )}

      {chosen && (
        <div className="overlay" onClick={() => setChosen(null)}>
          <div
            className="drawer"
            style={{ height: "auto", maxHeight: "90vh", margin: "auto" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="row">
              <h2>{chosen.name}</h2>
              <button onClick={() => setChosen(null)}>✕</button>
            </div>
            <div className="muted">EGP {chosen.price}</div>
            <p style={{ fontSize: 13 }}>Choose size</p>
            {(chosen.sizes?.length ? chosen.sizes : ["S", "M", "L", "XL"]).map(
              (s) => (
                <button
                  key={s}
                  className={"sizebtn " + (size === s ? "selected" : "")}
                  onClick={() => setSize(s)}
                >
                  {s}
                </button>
              )
            )}
            <p style={{ fontSize: 13 }}>Choose color</p>
            {(chosen.colors?.length ? chosen.colors : ["Black", "White"]).map(
              (c) => (
                <button
                  key={c}
                  className={"sizebtn " + (color === c ? "selected" : "")}
                  onClick={() => setColor(c)}
                >
                  {c}
                </button>
              )
            )}
            <button
              className="btn"
              style={{ width: "100%", marginTop: 20 }}
              onClick={add}
            >
              ADD TO BAG
            </button>
          </div>
        </div>
      )}

      {drawer && (
        <div className="overlay" onClick={() => setDrawer(false)}>
          <div className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="row">
              <h2>YOUR BAG</h2>
              <button onClick={() => setDrawer(false)}>✕</button>
            </div>

            {cart.length === 0 ? (
              <p className="muted">Your bag is empty.</p>
            ) : (
              cart.map((x, i) => (
                <div className="cartline row" key={i}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    {x.image_url && (
                      <img
                        src={x.image_url}
                        alt={x.name}
                        style={{
                          width: 58,
                          height: 68,
                          objectFit: "cover",
                        }}
                      />
                    )}
                    <div>
                      <b>{x.name}</b>
                      <div className="muted">
                        {x.size} / {x.color} · Qty {x.qty}
                      </div>
                    </div>
                  </div>
                  <b>EGP {x.price * x.qty}</b>
                  <button onClick={() => setCart((c) => c.filter((_, j) => j !== i))}>
                    ×
                  </button>
                </div>
              ))
            )}

            {cart.length > 0 && (
              <>
                <div
                  className="row"
                  style={{ marginTop: 25, fontWeight: 900 }}
                >
                  <span>PRODUCTS TOTAL</span>
                  <span>EGP {subtotal}</span>
                </div>
                <div className="row" style={{ marginTop: 12 }}>
                  <span>SHIPPING</span>
                  <span>EGP {shippingFee}</span>
                </div>
                <div
                  className="row"
                  style={{ marginTop: 12, fontWeight: 900 }}
                >
                  <span>FINAL TOTAL</span>
                  <span>EGP {total}</span>
                </div>
                <button
                  className="btn"
                  style={{ width: "100%", marginTop: 20 }}
                  onClick={() => setCheckout(true)}
                >
                  CHECKOUT
                </button>
              </>
            )}

            {checkout && (
              <form onSubmit={order} style={{ marginTop: 24 }}>
                <h3>DELIVERY DETAILS</h3>

                <label className="field" style={{ margin: "12px 0" }}>
                  المحافظة
                  <select
                    value={governorate}
                    onChange={(e) => setGovernorate(e.target.value)}
                  >
                    <option value="القاهرة">القاهرة</option>
                    <option value="الإسكندرية">الإسكندرية</option>
                    <option value="الجيزة">الجيزة</option>
                    <option value="القليوبية">القليوبية</option>
                    <option value="البحيرة">البحيرة</option>
                    <option value="الشرقية">الشرقية</option>
                    <option value="الدقهلية">الدقهلية</option>
                    <option value="الغربية">الغربية</option>
                    <option value="المنوفية">المنوفية</option>
                    <option value="كفر الشيخ">كفر الشيخ</option>
                    <option value="دمياط">دمياط</option>
                    <option value="بورسعيد">بورسعيد</option>
                    <option value="الإسماعيلية">الإسماعيلية</option>
                    <option value="السويس">السويس</option>
                    <option value="شمال سيناء">شمال سيناء</option>
                    <option value="جنوب سيناء">جنوب سيناء</option>
                    <option value="الفيوم">الفيوم</option>
                    <option value="بني سويف">بني سويف</option>
                    <option value="المنيا">المنيا</option>
                    <option value="أسيوط">أسيوط</option>
                    <option value="سوهاج">سوهاج</option>
                    <option value="قنا">قنا</option>
                    <option value="الأقصر">الأقصر</option>
                    <option value="أسوان">أسوان</option>
                    <option value="الوادي الجديد">الوادي الجديد</option>
                    <option value="مطروح">مطروح</option>
                    <option value="البحر الأحمر">البحر الأحمر</option>
                  </select>
                </label>

                {[
                  ["customer_name", "Full name"],
                  ["phone", "Phone number"],
                  ["address", "Delivery address"],
                  ["notes", "Order notes (optional)"],
                ].map(([k, l]) => (
                  <label className="field" style={{ margin: "12px 0" }} key={k}>
                    {l}
                    {k === "notes" ? (
                      <textarea
                        value={(form as any)[k]}
                        onChange={(e) =>
                          setForm({ ...form, [k]: e.target.value })
                        }
                      />
                    ) : (
                      <input
                        required
                        value={(form as any)[k]}
                        onChange={(e) =>
                          setForm({ ...form, [k]: e.target.value })
                        }
                      />
                    )}
                  </label>
                ))}

                <div className="notice">
                  Shipping to {governorate}: EGP {shippingFee}
                  <br />
                  Products: EGP {subtotal}
                  <br />
                  Total including shipping: EGP {total}
                </div>

                <div className="notice">
                  Payment method: Cash on delivery.
                </div>

                <button
                  className="btn"
                  disabled={busy}
                  style={{ width: "100%" }}
                >
                  {busy ? "SENDING..." : "PLACE ORDER"}
                </button>
              </form>
            )}

            {done && <div className="notice">{done}</div>}
          </div>
        </div>
      )}
    </main>
  );
}
