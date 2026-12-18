
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { supabase, configured } from "../lib/supabase";

type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category: string;
  audience?: string;
  image_url: string | null;
  back_image_url?: string | null;
  gallery_images?: string[] | null;
  color_images?: Record<string, string> | null;
  color_print_images?: Record<string, { front?: string | null; back?: string | null }> | null;
  print_front_image_url?: string | null;
  print_back_image_url?: string | null;
  colors: string[];
  sizes: string[];
  stock: number;
  active: boolean;
};

type PrintSide = "front" | "back" | "front_back";

function getColorLabel(color: string) {
  const key = color.trim().toLowerCase();
  if (key === "كريمي") return "أوف وايت";
  return color;
}

function getColorHex(color: string) {
  const key = color.trim().toLowerCase();
  const colors: Record<string, string> = {
    black: "#171717", white: "#ffffff", beige: "#d8c3a5", gray: "#8b8b8b", grey: "#8b8b8b",
    navy: "#172b4d", brown: "#70452f", olive: "#687044", burgundy: "#721c35",
    red: "#c62828", blue: "#2457a6", lightblue: "#8bbce8", green: "#28734b",
    yellow: "#f2cf45", orange: "#e98232", pink: "#e7a4b5", purple: "#754b91",
    cream: "#f1e7d2", charcoal: "#414141", khaki: "#b5a477",
    "off white": "#f7f3e9", offwhite: "#f7f3e9",
    janzari: "#004C4C", "jan zary": "#004C4C", teal: "#004C4C",
    أسود: "#171717", أبيض: "#ffffff", ابيض: "#ffffff", بيج: "#d8c3a5", رمادي: "#8b8b8b",
    كريمي: "#f7f3e9", "أوف وايت": "#f7f3e9", "اوف وايت": "#f7f3e9",
    كحلي: "#172b4d", بني: "#70452f", زيتي: "#687044", نبيتي: "#721c35", أحمر: "#c62828",
    أزرق: "#2457a6", أخضر: "#28734b", أصفر: "#f2cf45", وردي: "#e7a4b5", موف: "#754b91",
    جنزاري: "#004C4C", "جنزاري غامق": "#004C4C", "جنزاري متوسط": "#004C4C",
    "جنزاري مائل للأزرق": "#004C4C",
  };
  return colors[key] || "#b8b8b8";
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [filter, setFilter] = useState("all");
  const [audience, setAudience] = useState("all");
  const [menuOpen, setMenuOpen] = useState(false);
  const [cart, setCart] = useState<any[]>([]);
  const [drawer, setDrawer] = useState(false);
  const [chosen, setChosen] = useState<Product | null>(null);
  const [productImageIndex, setProductImageIndex] = useState(0);
  const [size, setSize] = useState("M");
  const [color, setColor] = useState("Black");
  const [notice, setNotice] = useState("");
  const [checkout, setCheckout] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [printPricing, setPrintPricing] = useState({
    small_front: 50,
    large_front: 100,
    small_front_back: 90,
    large_front_back: 170,
  });
  const [printEnabled, setPrintEnabled] = useState(false);
  const [printSize, setPrintSize] = useState("small");
  const [printSides, setPrintSides] = useState<PrintSide>("front");
  const [printPreviewSide, setPrintPreviewSide] = useState<"front" | "back">("front");
  const [frontDesignFile, setFrontDesignFile] = useState<File | null>(null);
  const [backDesignFile, setBackDesignFile] = useState<File | null>(null);
  const [frontDesignPreview, setFrontDesignPreview] = useState("");
  const [backDesignPreview, setBackDesignPreview] = useState("");
  const [frontPosition, setFrontPosition] = useState({ x: 50, y: 48, scale: 1 });
  const [backPosition, setBackPosition] = useState({ x: 50, y: 48, scale: 1 });
  const stageRef = useRef<HTMLDivElement | null>(null);
  const draggingDesign = useRef(false);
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

  useEffect(() => {
    if (!configured) return;
    supabase
      .from("print_pricing")
      .select("small_front, large_front, small_front_back, large_front_back")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setPrintPricing({
            small_front: Number(data.small_front),
            large_front: Number(data.large_front),
            small_front_back: Number(data.small_front_back),
            large_front_back: Number(data.large_front_back),
          });
        }
      });
  }, []);

  const shown = useMemo(
    () =>
      products.filter(
        (p) =>
          (audience === "all" || (p.audience || "men") === audience) &&
          (filter === "all" || p.category === filter)
      ),
    [products, audience, filter]
  );

  const collectionTitle =
    audience === "men"
      ? "MEN / رجالي"
      : audience === "women"
        ? "WOMEN / حريمي"
        : audience === "kids"
          ? "KIDS / أطفال"
          : "SHOP ALL.";

  const subtotal = cart.reduce((s, x) => s + x.price * x.qty, 0);

  // Shipping calculation intentionally kept unchanged.
  const shippingFee =
    governorate === "القاهرة" || governorate === "الجيزة"
      ? 65
      : governorate === "الإسكندرية"
        ? 85
        : 100;

  const total = subtotal + shippingFee;

  // The selected color image becomes the first product gallery image.
  const selectedColorImage =
    chosen?.color_images?.[color] || chosen?.image_url || null;

  const chosenImages = chosen
    ? [
        selectedColorImage,
        ...(chosen.gallery_images || []),
      ].filter((image): image is string => Boolean(image))
    : [];

  // Prefer print mockups for the selected color; fall back to legacy product-wide mockups.
  const selectedColorPrintImages = chosen?.color_print_images?.[color];
  const printFrontImage = selectedColorPrintImages?.front || chosen?.print_front_image_url || null;
  const printBackImage = selectedColorPrintImages?.back || chosen?.print_back_image_url || null;

  const currentPrintPrice = !printEnabled
    ? 0
    : printSides === "front_back"
      ? printSize === "small"
        ? printPricing.small_front_back
        : printPricing.large_front_back
      : printSize === "small"
        ? printPricing.small_front
        : printPricing.large_front;

  function selectPrintSides(sides: PrintSide) {
    setPrintSides(sides);
    if (sides === "front") setPrintPreviewSide("front");
    if (sides === "back") setPrintPreviewSide("back");
  }

  async function uploadCustomerDesign(file: File, prefix: string) {
    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const safeExt = ext === "jpg" || ext === "jpeg" || ext === "png" ? ext : "png";
    const path = `customer-designs/${Date.now()}-${Math.random().toString(36).slice(2)}-${prefix}.${safeExt}`;
    const { error } = await supabase.storage.from("designs").upload(path, file, {
      contentType: file.type || "image/png",
      upsert: false,
    });
    if (error) throw error;
    return path;
  }

  async function add() {
    if (!chosen || busy) return;

    if (printEnabled && (printSides === "front" || printSides === "front_back") && !frontDesignFile) {
      setNotice("ارفع تصميم الوش الأول");
      return;
    }

    if (printEnabled && (printSides === "back" || printSides === "front_back") && !backDesignFile) {
      setNotice("ارفع تصميم الظهر الأول");
      return;
    }

    if (printEnabled && (printSides === "front" || printSides === "front_back") && !printFrontImage) {
      setNotice("صورة معاينة طباعة الوش غير مضافة لهذا المنتج. أضفها من لوحة الإدارة أولاً.");
      return;
    }

    if (printEnabled && (printSides === "back" || printSides === "front_back") && !printBackImage) {
      setNotice("صورة معاينة طباعة الظهر غير مضافة لهذا المنتج. أضفها من لوحة الإدارة أولاً.");
      return;
    }

    setBusy(true);

    try {
      let frontDesignPath: string | null = null;
      let backDesignPath: string | null = null;

      if (printEnabled && (printSides === "front" || printSides === "front_back") && frontDesignFile) {
        frontDesignPath = await uploadCustomerDesign(frontDesignFile, "front");
      }

      if (printEnabled && (printSides === "back" || printSides === "front_back") && backDesignFile) {
        backDesignPath = await uploadCustomerDesign(backDesignFile, "back");
      }

      const printPrice = currentPrintPrice;

      const item = {
        ...chosen,
        image_url: selectedColorImage,
        size,
        color,
        qty: 1,
        base_price: Number(chosen.price),
        print_enabled: printEnabled,
        print_size: printEnabled ? printSize : null,
        print_sides: printEnabled ? printSides : null,
        print_price: printPrice,
        price: Number(chosen.price) + printPrice,
        front_design_path: frontDesignPath,
        back_design_path: backDesignPath,
        front_position: printEnabled && (printSides === "front" || printSides === "front_back") ? frontPosition : null,
        back_position: printEnabled && (printSides === "back" || printSides === "front_back") ? backPosition : null,
      };

      setCart((c) => [...c, item]);
      setChosen(null);
      setPrintEnabled(false);
      setFrontDesignFile(null);
      setBackDesignFile(null);
      setFrontDesignPreview("");
      setBackDesignPreview("");
      setPrintSize("small");
      setPrintSides("front");
      setPrintPreviewSide("front");
      setFrontPosition({ x: 50, y: 48, scale: 1 });
      setBackPosition({ x: 50, y: 48, scale: 1 });
      setNotice("Added to your bag");
      setTimeout(() => setNotice(""), 2200);
    } catch (err: any) {
      setNotice("تعذر رفع التصميم: " + (err?.message || String(err)));
    } finally {
      setBusy(false);
    }
  }

  function handleDesignFile(file: File | undefined, side: "front" | "back") {
    if (!file) return;

    if (!["image/png", "image/jpeg"].includes(file.type)) {
      setNotice("ارفع صورة PNG أو JPG فقط");
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setNotice("حجم الصورة لازم يكون أقل من 8 ميجابايت");
      return;
    }

    const preview = URL.createObjectURL(file);

    if (side === "front") {
      if (frontDesignPreview) URL.revokeObjectURL(frontDesignPreview);
      setFrontDesignFile(file);
      setFrontDesignPreview(preview);
      setPrintPreviewSide("front");
    } else {
      if (backDesignPreview) URL.revokeObjectURL(backDesignPreview);
      setBackDesignFile(file);
      setBackDesignPreview(preview);
      setPrintPreviewSide("back");
    }
  }

  function moveDesignPointer(e: React.PointerEvent<HTMLDivElement>) {
    if (!draggingDesign.current || !stageRef.current) return;

    const rect = stageRef.current.getBoundingClientRect();
    const next = {
      x: Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100)),
      y: Math.max(8, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100)),
    };

    if (printPreviewSide === "front") {
      setFrontPosition((p) => ({ ...p, ...next }));
    } else {
      setBackPosition((p) => ({ ...p, ...next }));
    }
  }

  async function order(e: React.FormEvent<HTMLFormElement>) {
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
          base_price: x.base_price ?? x.price,
          print_enabled: Boolean(x.print_enabled),
          print_size: x.print_size || null,
          print_sides: x.print_sides || null,
          print_price: Number(x.print_price || 0),
          front_design_path: x.front_design_path || null,
          back_design_path: x.back_design_path || null,
          front_position: x.front_position || null,
          back_position: x.back_position || null,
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

  function openProduct(product: Product) {
    setChosen(product);
    setProductImageIndex(0);
    setSize(product.sizes?.[0] || "M");
    setColor(product.colors?.[0] || "Black");
    setPrintEnabled(false);
    setPrintSize("small");
    setPrintSides("front");
    setPrintPreviewSide("front");
    setFrontDesignFile(null);
    setBackDesignFile(null);
    setFrontDesignPreview("");
    setBackDesignPreview("");
    setFrontPosition({ x: 50, y: 48, scale: 1 });
    setBackPosition({ x: 50, y: 48, scale: 1 });
  }

  return (
    <main>
      <header className="top">
        <a href="/" className="brand" style={{ textDecoration: "none", color: "inherit" }}>
          KIN<span style={{ fontSize: 10, verticalAlign: "top" }}>®</span>
        </a>
        <nav className="nav">
          <div className="menu-wrap">
            <button
              className={`header-action menu-trigger ${menuOpen ? "is-active" : ""}`}
              type="button"
              aria-expanded={menuOpen}
              aria-haspopup="true"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="menu-trigger-icon">{menuOpen ? "×" : "☰"}</span>
              <span>MENU</span>
            </button>
            {menuOpen && (
              <>
                <button className="menu-dismiss" aria-label="Close menu" onClick={() => setMenuOpen(false)} />
                <div className="menu-dropdown">
                  <div className="menu-heading"><span>EXPLORE KIN</span><small>FIND YOUR STYLE</small></div>
                  <button type="button" onClick={() => { setAudience("all"); setFilter("all"); setMenuOpen(false); window.scrollTo({ top: 0, behavior: "smooth" }); }}><span>01</span> HOME <b>↗</b></button>
                  <button type="button" onClick={() => { setAudience("men"); setFilter("all"); setMenuOpen(false); document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" }); }}><span>02</span> MEN / رجالي <b>↗</b></button>
                  <button type="button" onClick={() => { setAudience("women"); setFilter("all"); setMenuOpen(false); document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" }); }}><span>03</span> WOMEN / حريمي <b>↗</b></button>
                  <button type="button" onClick={() => { setAudience("kids"); setFilter("all"); setMenuOpen(false); document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" }); }}><span>04</span> KIDS / أطفال <b>↗</b></button>
                  <a href="#contact" onClick={() => setMenuOpen(false)}><span>05</span> CONTACT US <b>↗</b></a>
                  <div className="menu-foot">KIN® — STREETWEAR / DROP 001</div>
                </div>
              </>
            )}
          </div>
          <button className="header-action bag-trigger" onClick={() => { setDrawer(true); setMenuOpen(false); }}>
            <span>BAG</span><span className="bag-count">{cart.reduce((s, x) => s + x.qty, 0)}</span><span className="bag-icon">↗</span>
          </button>
        </nav>
      </header>

      <section className="hero">
        <div className="eyebrow">KIN / STREETWEAR — DROP 001</div>
        <h1>WEAR<br />YOUR<br />IDENTITY.</h1>
        <p>Not just clothes. A statement. Discover the KIN collection and make every day your own.</p>
        <a href="#shop"><button className="btn light" style={{ marginTop: 18 }}>SHOP THE DROP ↗</button></a>
      </section>

      <div style={{ padding: "17px 22px", textAlign: "center", fontSize: 11, fontWeight: 800, letterSpacing: 3, borderBottom: "1px solid #ddd" }}>
        BUILT TO STAND OUT　✳　MADE FOR YOUR EVERYDAY　✳　KIN STREETWEAR
      </div>

      <section className="section wrap" id="shop">
        <div className="sectionhead">
          <div>
            <div className="eyebrow" style={{ color: "#777" }}>THE COLLECTION</div>
            <h2>{collectionTitle}</h2>
          </div>
          <span className="muted">{shown.length} PRODUCTS</span>
        </div>

        {!configured && <div className="notice">Store preview: connect the database to load your products and receive orders.</div>}

        <div className="filters">
          {[["all", "ALL"], ["hoodie", "HOODIES"], ["tee", "T-SHIRTS"]].map(([v, l]) => (
            <button key={v} className={"chip " + (filter === v ? "active" : "")} onClick={() => setFilter(v)}>{l}</button>
          ))}
        </div>

        {configured && shown.length === 0 ? (
          <div className="notice">لا توجد منتجات في هذا القسم حاليًا. تابعونا قريبًا.</div>
        ) : null}

        <div className="grid">
          {shown.map((p) => (
            <article
              className="card"
              key={p.id}
              role="button"
              tabIndex={0}
              onClick={() => openProduct(p)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  openProduct(p);
                }
              }}
              style={{ cursor: "pointer" }}
            >
              <div className="photo">
                {p.image_url ? <img src={p.image_url} alt={p.name} /> : <div className="placeholder">KIN</div>}
              </div>
              <div className="info">
                <b>{p.name}</b>
                <div className="muted">{p.category === "hoodie" ? "HOODIE" : "T-SHIRT"} · {p.description || "KIN Streetwear"}</div>
                <div className="row">
                  <div className="price">EGP {Number(p.price).toLocaleString("en-EG")}</div>
                  <button className="btn" onClick={(e) => { e.stopPropagation(); openProduct(p); }}>ADD +</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="about" id="about">
        <div className="eyebrow" style={{ color: "#777" }}>THE KIN PHILOSOPHY</div>
        <h2>LESS NOISE.<br />MORE IDENTITY.</h2>
        <p style={{ color: "#666", fontSize: 14 }}>Designed to make a statement. Created to be worn your way.</p>
      </section>

     <footer className="footer" id="contact">
  <div className="brand">KIN®</div>
  <p><small>FIND YOUR STYLE. MAKE IT YOURS.</small></p>

  <div style={{ margin: "14px 0" }}>
    <small>CONTACT US ON WHATSAPP</small>

    <p style={{ margin: "10px 0 6px" }}>
      <a
        href="https://wa.me/201152893338"
        target="_blank"
        rel="noopener noreferrer"
        style={{ color: "inherit", textDecoration: "none", fontWeight: 700 }}
      >
        01152893338
      </a>
    </p>

    <p style={{ margin: "6px 0" }}>
      <a
        href="https://wa.me/201018765669"
        target="_blank"
        rel="noopener noreferrer"
        style={{ color: "inherit", textDecoration: "none", fontWeight: 700 }}
      >
        01018765669
      </a>
    </p>
  </div>

  <div style={{ margin: "14px 0" }}>
    <a
      href="https://www.instagram.com/kinstore31/"
      target="_blank"
      rel="noopener noreferrer"
      style={{ color: "inherit", textDecoration: "none", fontWeight: 800, letterSpacing: 1 }}
    >
      INSTAGRAM @KINSTORE31 ↗
    </a>
  </div>

  <small>© {new Date().getFullYear()} KIN. ALL RIGHTS RESERVED.</small>
</footer>

      {notice && (
        <div className="notice" style={{ position: "fixed", bottom: 15, left: "50%", transform: "translateX(-50%)", background: "#171717", color: "white", zIndex: 20 }}>
          {notice}
        </div>
      )}

      {chosen && (
        <div className="overlay" onClick={() => setChosen(null)}>
          <div className="drawer product-drawer" style={{ height: "auto", maxHeight: "94vh", margin: "auto" }} onClick={(e) => e.stopPropagation()}>
            <div className="product-modal-head">
              <div>
                <div className="product-kicker">KIN / MADE TO BE YOURS</div>
                <h2>{chosen.name}</h2>
              </div>
              <button className="product-close" aria-label="Close" onClick={() => setChosen(null)}>✕</button>
            </div>

            <div className="product-gallery" style={{ marginTop: 12 }}>
              <div style={{ width: "100%", maxWidth: 390, aspectRatio: "3 / 4", margin: "0 auto", background: "#f1f1f1", borderRadius: 16, overflow: "hidden", display: "grid", placeItems: "center" }}>
                {chosenImages.length > 0 ? (
                  <img src={chosenImages[Math.min(productImageIndex, chosenImages.length - 1)]} alt={`${chosen.name} product view`} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                ) : <div className="placeholder">KIN</div>}
              </div>
              {chosenImages.length > 1 && (
                <div style={{ display: "flex", gap: 8, overflowX: "auto", marginTop: 10 }}>
                  {chosenImages.map((image, index) => (
                    <button key={`${image}-${index}`} type="button" onClick={() => setProductImageIndex(index)} aria-label={`Show product image ${index + 1}`} style={{ flex: "0 0 66px", width: 66, height: 78, padding: 3, border: productImageIndex === index ? "2px solid #171717" : "1px solid #ccc", borderRadius: 7, background: "white", overflow: "hidden" }}>
                      <img src={image} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                    </button>
                  ))}
                </div>
              )}
              <p className="muted" style={{ fontSize: 10, marginTop: 7 }}>صور المعرض لا تشمل صور معاينة الطباعة.</p>
            </div>

            <div className="product-info" style={{ marginTop: 14 }}>
              <div className="row" style={{ alignItems: "baseline" }}>
                <b className="product-price" style={{ fontSize: 20 }}>EGP {Number(chosen.price).toLocaleString("en-EG")}</b>
                <span className="muted" style={{ fontSize: 12 }}>{chosen.category === "hoodie" ? "HOODIE" : "T-SHIRT"}</span>
              </div>
              {chosen.description && <p style={{ fontSize: 13, lineHeight: 1.7, margin: "8px 0" }}>{chosen.description}</p>}
              <p className="muted" style={{ fontSize: 12, margin: "6px 0 12px" }}>{Number(chosen.stock) > 0 ? `متاح — ${chosen.stock} قطعة` : "يرجى التأكد من التوفر"}</p>
            </div>

            <div className="product-option-block">
              <p className="option-title">CHOOSE SIZE <span>اختار المقاس</span></p>
              {(chosen.sizes?.length ? chosen.sizes : ["S", "M", "L", "XL"]).map((s) => (
                <button key={s} className={"sizebtn " + (size === s ? "selected" : "")} onClick={() => setSize(s)}>{s}</button>
              ))}

              <p className="option-title color-title">COLOR <span>اللون المختار: {getColorLabel(color)}</span></p>
              <div className="color-options">
                {(chosen.colors?.length ? chosen.colors : ["Black", "White"]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={"color-choice " + (color === c ? "is-selected" : "")}
                    onClick={() => {
                      setColor(c);
                      setProductImageIndex(0);
                    }}
                    aria-label={getColorLabel(c)}
                    aria-pressed={color === c}
                    title={getColorLabel(c)}
                  >
                    <span className="color-dot" style={{ background: getColorHex(c) }} />
                  </button>
                ))}
              </div>
              {chosen.color_images?.[color] && (
                <p className="muted" style={{ fontSize: 11, marginTop: 4 }}>
                  صورة اللون المختار: {color}
                </p>
              )}
            </div>

            <div className="print-panel" style={{ marginTop: 18, paddingTop: 16 }}>
              <div className="row">
                <b>Customize Your Print</b>
                <label style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 13 }}>
                  <input type="checkbox" checked={printEnabled} onChange={(e) => setPrintEnabled(e.target.checked)} />
                  إضافة طباعة
                </label>
              </div>

              {!printEnabled ? (
                <p className="muted" style={{ fontSize: 12 }}>اختياري — تقدر تشتري المنتج من غير طباعة.</p>
              ) : (
                <>
                  <p style={{ fontSize: 13, marginBottom: 7 }}>حجم الطباعة</p>
                  <button className={"sizebtn " + (printSize === "small" ? "selected" : "")} onClick={() => setPrintSize("small")}>صغيرة</button>
                  <button className={"sizebtn " + (printSize === "large" ? "selected" : "")} onClick={() => setPrintSize("large")}>كبيرة</button>

                  <p style={{ fontSize: 13, margin: "12px 0 7px" }}>مكان الطباعة</p>
                  <div className="print-side-options">
                    <button type="button" className={"sizebtn " + (printSides === "front" ? "selected" : "")} onClick={() => selectPrintSides("front")}>الوش فقط</button>
                    <button type="button" className={"sizebtn " + (printSides === "back" ? "selected" : "")} onClick={() => selectPrintSides("back")}>الظهر فقط</button>
                    <button type="button" className={"sizebtn " + (printSides === "front_back" ? "selected" : "")} onClick={() => selectPrintSides("front_back")}>الوش والظهر</button>
                  </div>

                  <div className="print-upload-grid">
                    {(printSides === "front" || printSides === "front_back") && (
                      <label className="field">
                        تصميم الوش (PNG أو JPG)
                        <input type="file" accept="image/png,image/jpeg" onChange={(e) => handleDesignFile(e.target.files?.[0], "front")} />
                        {frontDesignFile && <small>تم اختيار: {frontDesignFile.name}</small>}
                      </label>
                    )}
                    {(printSides === "back" || printSides === "front_back") && (
                      <label className="field">
                        تصميم الظهر (PNG أو JPG)
                        <input type="file" accept="image/png,image/jpeg" onChange={(e) => handleDesignFile(e.target.files?.[0], "back")} />
                        {backDesignFile && <small>تم اختيار: {backDesignFile.name}</small>}
                      </label>
                    )}
                  </div>

                  <p style={{ fontSize: 13, fontWeight: 800, margin: "16px 0 8px" }}>صور المنتج المخصصة للطباعة</p>
                  <div className="print-garment-views">
                    <button type="button" className={"print-garment-card " + (printPreviewSide === "front" ? "active" : "")} onClick={() => setPrintPreviewSide("front")} disabled={printSides === "back"}>
                      <span>صورة الوش</span>
                      {printFrontImage ? <img src={printFrontImage} alt={`${chosen.name} print front`} /> : <small>صورة معاينة الوش غير مضافة</small>}
                      <small>{printSides === "back" ? "غير مختار للطباعة" : "اضغط لمعاينة تصميم الوش"}</small>
                    </button>

                    <button type="button" className={"print-garment-card " + (printPreviewSide === "back" ? "active" : "")} onClick={() => setPrintPreviewSide("back")} disabled={printSides === "front"}>
                      <span>صورة الظهر</span>
                      {printBackImage ? <img src={printBackImage} alt={`${chosen.name} print back`} /> : <small>صورة معاينة الظهر غير مضافة</small>}
                      <small>{printSides === "front" ? "غير مختار للطباعة" : "اضغط لمعاينة تصميم الظهر"}</small>
                    </button>
                  </div>

                  {printSides !== "front_back" && (
                    <div style={{ marginBottom: 9 }}>
                      <span className="muted" style={{ fontSize: 11 }}>
                        {printSides === "front" ? "معاينة الوش فقط" : "معاينة الظهر فقط"}
                      </span>
                    </div>
                  )}

                  {printSides === "front_back" && (
                    <div style={{ marginBottom: 9 }}>
                      <button type="button" className={"sizebtn " + (printPreviewSide === "front" ? "selected" : "")} onClick={() => setPrintPreviewSide("front")}>معاينة الوش</button>
                      <button type="button" className={"sizebtn " + (printPreviewSide === "back" ? "selected" : "")} onClick={() => setPrintPreviewSide("back")}>معاينة الظهر</button>
                    </div>
                  )}

                  <p style={{ fontSize: 13, marginBottom: 7 }}>المعاينة — اسحب التصميم بإصبعك لتغيير مكانه</p>

                  <div
                    ref={stageRef}
                    onPointerDown={(e) => {
                      if ((e.target as HTMLElement).closest("[data-print-design]")) {
                        draggingDesign.current = true;
                        e.currentTarget.setPointerCapture(e.pointerId);
                      }
                    }}
                    onPointerMove={moveDesignPointer}
                    onPointerUp={() => { draggingDesign.current = false; }}
                    onPointerCancel={() => { draggingDesign.current = false; }}
                    style={{ position: "relative", width: "100%", maxWidth: 310, margin: "0 auto", aspectRatio: "3 / 4", background: "#eee", overflow: "hidden", touchAction: "none", borderRadius: 8 }}
                  >
                    {(printPreviewSide === "back" ? printBackImage : printFrontImage) ? (
                      <img
                        src={(printPreviewSide === "back" ? printBackImage : printFrontImage) as string}
                        alt={printPreviewSide === "back" ? "Print back preview" : "Print front preview"}
                        style={{ width: "100%", height: "100%", objectFit: "contain", pointerEvents: "none" }}
                      />
                    ) : (
                      <div style={{ width: "100%", height: "100%", display: "grid", placeItems: "center", color: "#777", fontSize: 12, padding: 16, textAlign: "center" }}>
                        {printPreviewSide === "back"
                          ? "صورة معاينة طباعة الظهر غير مضافة. أضفها من لوحة الإدارة."
                          : "صورة معاينة طباعة الوش غير مضافة. أضفها من لوحة الإدارة."}
                      </div>
                    )}

                    {(printPreviewSide === "front" ? frontDesignPreview : backDesignPreview) && (
                      <img
                        data-print-design
                        src={printPreviewSide === "front" ? frontDesignPreview : backDesignPreview}
                        alt="Your print design"
                        draggable={false}
                        style={{
                          position: "absolute",
                          left: `${(printPreviewSide === "front" ? frontPosition : backPosition).x}%`,
                          top: `${(printPreviewSide === "front" ? frontPosition : backPosition).y}%`,
                          width: `${printSize === "small" ? 22 : 36}%`,
                          maxHeight: "55%",
                          objectFit: "contain",
                          transform: `translate(-50%, -50%) scale(${(printPreviewSide === "front" ? frontPosition : backPosition).scale})`,
                          cursor: "move",
                          touchAction: "none",
                          userSelect: "none",
                        }}
                      />
                    )}
                  </div>

                  <label className="field" style={{ marginTop: 12 }}>
                    تكبير / تصغير التصميم
                    <input
                      type="range"
                      min="0.5"
                      max="2"
                      step="0.05"
                      value={(printPreviewSide === "front" ? frontPosition : backPosition).scale}
                      onChange={(e) => {
                        const scale = Number(e.target.value);
                        if (printPreviewSide === "front") setFrontPosition((p) => ({ ...p, scale }));
                        else setBackPosition((p) => ({ ...p, scale }));
                      }}
                    />
                  </label>

                  <div className="notice" style={{ marginTop: 10 }}>
                    سعر المنتج: EGP {Number(chosen.price)}<br />
                    سعر الطباعة: EGP {currentPrintPrice}<br />
                    <b>الإجمالي: EGP {Number(chosen.price) + currentPrintPrice}</b>
                  </div>

                  <p className="muted" style={{ fontSize: 11 }}>المعاينة تقريبية لتوضيح مكان التصميم وحجمه، وليست ضمانًا لمقاس الطباعة الفعلي على القماش.</p>
                </>
              )}
            </div>

            <button className="btn" style={{ width: "100%", marginTop: 20 }} onClick={add} disabled={busy}>
              {busy ? "UPLOADING DESIGN..." : "ADD TO BAG"}
            </button>
          </div>
        </div>
      )}

      {drawer && (
        <div className="overlay" onClick={() => setDrawer(false)}>
          <div className="drawer bag-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="bag-header">
              <div><span className="bag-kicker">KIN / YOUR SELECTION</span><h2>YOUR BAG <span>({cart.reduce((s, x) => s + x.qty, 0)})</span></h2></div>
              <button className="bag-close" aria-label="Close bag" onClick={() => setDrawer(false)}>×</button>
            </div>

            {cart.length === 0 ? (
              <div className="bag-empty"><div className="empty-bag-icon">◇</div><h3>YOUR BAG IS EMPTY</h3><p>Looks like you haven’t found your fit yet.</p><button className="btn" onClick={() => setDrawer(false)}>EXPLORE COLLECTION</button></div>
            ) : (
              cart.map((x, i) => (
                <div className="cartline bag-item" key={i}>
                  <div className="bag-item-main">
                    {x.image_url && <img src={x.image_url} alt={x.name} />}
                    <div className="bag-item-details">
                      <b>{x.name}</b>
                      <div className="muted">SIZE {x.size} <span>·</span> {getColorLabel(x.color)}</div>
                      <div className="bag-qty">QTY: {x.qty}</div>
                      {x.print_enabled && (
                        <div className="muted" style={{ fontSize: 11 }}>
                          طباعة {x.print_size === "small" ? "صغيرة" : "كبيرة"} · {x.print_sides === "front" ? "الوش فقط" : x.print_sides === "back" ? "الظهر فقط" : "الوش والظهر"} · EGP {x.print_price}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="bag-item-side"><b>EGP {Number(x.price * x.qty).toLocaleString("en-EG")}</b><button aria-label="Remove item" onClick={() => setCart((c) => c.filter((_, j) => j !== i))}>REMOVE ×</button></div>
                </div>
              ))
            )}

            {cart.length > 0 && (
              <>
                <div className="row" style={{ marginTop: 25, fontWeight: 900 }}><span>PRODUCTS TOTAL</span><span>EGP {subtotal}</span></div>
                <div className="row" style={{ marginTop: 12 }}><span>SHIPPING</span><span>EGP {shippingFee}</span></div>
                <div className="row" style={{ marginTop: 12, fontWeight: 900 }}><span>FINAL TOTAL</span><span>EGP {total}</span></div>
                <button className="btn" style={{ width: "100%", marginTop: 20 }} onClick={() => setCheckout(true)}>CHECKOUT</button>
              </>
            )}

            {checkout && (
              <form onSubmit={order} style={{ marginTop: 24 }}>
                <h3>DELIVERY DETAILS</h3>
                <label className="field" style={{ margin: "12px 0" }}>
                  المحافظة
                  <select value={governorate} onChange={(e) => setGovernorate(e.target.value)}>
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
                      <textarea value={(form as any)[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                    ) : (
                      <input required value={(form as any)[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                    )}
                  </label>
                ))}

                <div className="notice">
                  Shipping to {governorate}: EGP {shippingFee}<br />
                  Products: EGP {subtotal}<br />
                  Total including shipping: EGP {total}
                </div>
                <div className="notice">Payment method: Cash on delivery.</div>
                <button className="btn" disabled={busy} style={{ width: "100%" }}>{busy ? "SENDING..." : "PLACE ORDER"}</button>
              </form>
            )}
            {done && <div className="notice">{done}</div>}
          </div>
        </div>
      )}

      <style jsx>{`
        .nav { display:flex; align-items:center; gap:10px; }
        .menu-wrap { position:relative; z-index:42; }
        .header-action { min-height:42px; display:inline-flex; align-items:center; justify-content:center; gap:9px; padding:0 15px; border:1px solid #dededb; border-radius:3px; background:#fff; color:#171717; font:inherit; font-size:10px; font-weight:900; letter-spacing:1.5px; cursor:pointer; transition:background .2s,color .2s,border-color .2s; }
        .header-action:hover, .header-action.is-active { background:#171717; color:#fff; border-color:#171717; }
        .menu-trigger-icon { font-size:15px; line-height:1; }
        .bag-trigger { background:#171717; color:#fff; border-color:#171717; }
        .bag-trigger:hover { background:#3a3a3a; border-color:#3a3a3a; }
        .bag-count { min-width:19px; height:19px; display:grid; place-items:center; padding:0 4px; border-radius:50%; background:#fff; color:#171717; font-size:9px; letter-spacing:0; }
        .bag-icon { font-size:15px; }
        .menu-dismiss { position:fixed; inset:0; z-index:-1; border:0; background:transparent; cursor:default; }
        .menu-dropdown { position:absolute; top:calc(100% + 13px); right:0; z-index:45; width:min(320px, calc(100vw - 32px)); display:flex; flex-direction:column; padding:20px; background:#fff; color:#171717; border:1px solid #e8e8e5; box-shadow:0 22px 65px rgba(0,0,0,.18); animation:menuIn .18s ease-out; }
        .menu-heading { display:flex; flex-direction:column; gap:5px; padding:2px 2px 17px; margin-bottom:7px; border-bottom:1px solid #e9e9e6; font-size:12px; font-weight:900; letter-spacing:2px; }
        .menu-heading small, .menu-foot { color:#999; font-size:9px; font-weight:700; letter-spacing:1.5px; }
        .menu-dropdown button, .menu-dropdown a { display:flex; align-items:center; gap:13px; width:100%; padding:14px 3px; border:0; border-bottom:1px solid #f0f0ee; background:transparent; color:inherit; text-align:left; text-decoration:none; font:inherit; font-size:12px; font-weight:900; letter-spacing:.7px; cursor:pointer; }
        .menu-dropdown button > span, .menu-dropdown a > span { color:#aaa; font-size:9px; font-weight:600; }
        .menu-dropdown button b, .menu-dropdown a b { margin-left:auto; font-size:14px; font-weight:400; }
        .menu-dropdown button:hover, .menu-dropdown a:hover { padding-left:9px; background:#f7f7f5; }
        .menu-foot { padding:17px 2px 0; }
        @keyframes menuIn { from { opacity:0; transform:translateY(-7px); } to { opacity:1; transform:translateY(0); } }
        .bag-drawer { width:min(100%, 510px) !important; height:100% !important; max-height:100dvh !important; margin:0 0 0 auto !important; padding:28px 25px calc(24px + env(safe-area-inset-bottom)) !important; background:#fff !important; color:#171717; border-radius:0 !important; box-shadow:-18px 0 60px rgba(0,0,0,.18); overflow-y:auto; }
        .bag-header { display:flex; align-items:center; justify-content:space-between; padding-bottom:22px; border-bottom:1px solid #e9e9e6; }
        .bag-kicker { color:#999; font-size:9px; font-weight:800; letter-spacing:2px; }
        .bag-header h2 { margin:7px 0 0; font-size:26px; letter-spacing:-1px; }
        .bag-header h2 span { color:#999; font-size:14px; font-weight:500; }
        .bag-close { width:39px; height:39px; border:1px solid #e5e5e2; border-radius:50%; background:#fff; font-size:24px; cursor:pointer; }
        .bag-empty { min-height:55vh; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; }
        .empty-bag-icon { width:70px; height:70px; display:grid; place-items:center; margin-bottom:20px; border:1px solid #e4e4e1; border-radius:50%; color:#777; font-size:35px; }
        .bag-empty h3 { margin:0; font-size:15px; letter-spacing:1.5px; }
        .bag-empty p { margin:9px 0 22px; color:#888; font-size:12px; }
        .bag-empty .btn { min-height:46px; padding:0 22px; border-radius:2px; font-size:10px; letter-spacing:1px; }
        .bag-item { display:flex; align-items:center; justify-content:space-between; gap:14px; padding:18px 0; border-bottom:1px solid #ededeb; }
        .bag-item-main { display:flex; align-items:center; gap:14px; min-width:0; }
        .bag-item-main > img { width:78px !important; height:94px !important; object-fit:cover !important; background:#f2f2ef; }
        .bag-item-details { min-width:0; }
        .bag-item-details > b { display:block; margin-bottom:7px; font-size:13px; }
        .bag-item-details .muted { font-size:10px; letter-spacing:.5px; }
        .bag-qty { margin-top:9px; color:#777; font-size:9px; font-weight:800; letter-spacing:1px; }
        .bag-item-side { display:flex; flex-direction:column; align-items:flex-end; gap:15px; flex:0 0 auto; }
        .bag-item-side > b { font-size:12px; white-space:nowrap; }
        .bag-item-side button { padding:4px 0; border:0; background:transparent; color:#999; font-size:8px; font-weight:800; letter-spacing:1px; cursor:pointer; }
        .bag-item-side button:hover { color:#171717; }
        .bag-drawer .cartline { margin:0; }
        .product-drawer {
          width: min(100%, 560px) !important;
          padding: 22px !important;
          border-radius: 22px 22px 0 0 !important;
          background: #fff !important;
          color: #171717;
          box-shadow: 0 -16px 60px rgba(0,0,0,.18);
          overflow-y: auto;
        }
        .product-modal-head { display:flex; align-items:center; justify-content:space-between; gap:16px; margin-bottom:12px; }
        .product-kicker { color:#8b8b8b; font-size:9px; letter-spacing:2.4px; font-weight:800; margin-bottom:6px; }
        .product-modal-head h2 { margin:0; font-size:25px; line-height:1.15; letter-spacing:-.7px; }
        .product-close { width:38px; height:38px; flex:0 0 38px; border:1px solid #e5e5e5; border-radius:50%; background:#fafafa; font-size:18px; cursor:pointer; }
        .product-gallery > div:first-child { background:linear-gradient(145deg,#f7f7f5,#ecece9) !important; }
        .product-gallery img { transition:opacity .2s ease; }
        .product-info { border-bottom:1px solid #ededed; padding-bottom:14px; }
        .product-price { font-size:23px !important; letter-spacing:-.5px; }
        .product-option-block { padding-top:15px; }
        .option-title { display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:11px !important; font-weight:900; letter-spacing:1.3px; margin:0 0 12px !important; }
        .option-title span { color:#999; font-size:10px; letter-spacing:0; font-weight:500; }
        .product-drawer .sizebtn { min-width:43px; min-height:42px; padding:0 12px; margin:0 7px 8px 0; border:1px solid #dedede; border-radius:9px; background:#fff; color:#222; font-size:13px; transition:all .18s ease; }
        .product-drawer .sizebtn.selected { background:#171717; color:#fff; border-color:#171717; box-shadow:0 4px 12px rgba(0,0,0,.13); }
        .color-title { margin-top:13px !important; }
        .color-options { display:flex; flex-wrap:wrap; gap:13px 15px; padding:2px 0 8px; }
        .color-choice { display:flex; flex-direction:column; align-items:center; justify-content:center; min-width:44px; min-height:44px; padding:4px; border:0; background:transparent; color:#444; cursor:pointer; }
        .color-dot { width:34px; height:34px; display:block; border-radius:50%; border:1px solid rgba(0,0,0,.16); box-shadow:inset 0 0 0 2px rgba(255,255,255,.65); transition:transform .18s ease, box-shadow .18s ease; }
        .color-choice.is-selected .color-dot { transform:scale(1.08); box-shadow:0 0 0 2px #fff,0 0 0 4px #171717; }
        .print-panel { border-top:1px solid #e9e9e9; }
        .print-side-options { display:flex; flex-wrap:wrap; gap:6px; }
        .print-upload-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; margin-top:12px; }
        .print-garment-views { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; margin:14px 0 18px; }
        .print-garment-card { min-width:0; display:flex; flex-direction:column; align-items:center; gap:7px; padding:10px; border:1px solid #e3e3e3; border-radius:12px; background:#fafafa; color:#222; cursor:pointer; text-align:center; }
        .print-garment-card.active { border:2px solid #171717; padding:9px; background:#fff; }
        .print-garment-card:disabled { opacity:.55; cursor:not-allowed; }
        .print-garment-card > span { font-size:12px; font-weight:900; }
        .print-garment-card img { display:block; width:100%; aspect-ratio:3 / 4; object-fit:contain; border-radius:7px; background:#f0f0ee; }
        .print-garment-card small { font-size:10px; line-height:1.5; color:#777; }
        .print-panel > .row b { font-size:15px; letter-spacing:-.2px; }
        .print-panel .field { display:grid; gap:8px; font-size:12px; font-weight:700; min-width:0; }
        .print-panel input[type="file"] { width:100%; min-width:0; padding:12px; border:1px dashed #cfcfcf; border-radius:11px; background:#fafafa; font-size:11px; }
        .print-panel input[type="range"] { accent-color:#171717; }
        .product-drawer .btn { min-height:48px; border-radius:11px; letter-spacing:1px; font-weight:800; }
        @media (max-width:600px) {
          .header-action { min-height:39px; padding:0 11px; font-size:9px; }
          .nav { gap:7px; }
          .menu-dropdown { right:-4px; }
          .bag-drawer { width:100% !important; padding:22px 18px calc(20px + env(safe-area-inset-bottom)) !important; }
          .bag-header h2 { font-size:23px; }
          .bag-item-main { gap:10px; }
          .bag-item-main > img { width:67px !important; height:82px !important; }
          .bag-item-side > b { font-size:11px; }
          .product-drawer { width:100% !important; max-height:96vh !important; padding:18px 17px calc(20px + env(safe-area-inset-bottom)) !important; border-radius:20px 20px 0 0 !important; }
          .product-modal-head h2 { font-size:22px; }
          .product-gallery > div:first-child { max-width:100% !important; aspect-ratio:.92 !important; }
          .color-options { gap:12px 13px; }
          .print-garment-views { grid-template-columns:1fr 1fr; gap:7px; }
          .print-garment-card { padding:7px; }
          .print-garment-card.active { padding:6px; }
          .print-upload-grid { grid-template-columns:1fr; }
        }
      `}</style>
    </main>
  );
}
