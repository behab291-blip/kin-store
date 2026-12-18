
"use client";

import { useEffect, useState } from "react";
import { supabase, configured } from "../../lib/supabase";

const COLOR_PRESETS = [
  { name: "Black", label: "أسود / Black", hex: "#111111" },
  { name: "White", label: "أبيض / White", hex: "#FFFFFF" },
  { name: "Beige", label: "بيج / Beige", hex: "#D8C3A5" },
  { name: "Cream", label: "كريمي / Cream", hex: "#FFFDD0" },
  { name: "Gray", label: "رمادي / Gray", hex: "#808080" },
  { name: "Light Gray", label: "رمادي فاتح / Light Gray", hex: "#D3D3D3" },
  { name: "Charcoal", label: "فحمي / Charcoal", hex: "#36454F" },
  { name: "Navy", label: "كحلي / Navy", hex: "#172554" },
  { name: "Blue", label: "أزرق / Blue", hex: "#2563EB" },
  { name: "Light Blue", label: "أزرق فاتح / Light Blue", hex: "#87CEEB" },
  { name: "Janzari", label: "جنزاري / Janzari", hex: "#168C8C" },
  { name: "Teal", label: "تركواز / Teal", hex: "#008080" },
  { name: "Green", label: "أخضر / Green", hex: "#228B22" },
  { name: "Olive", label: "زيتي / Olive", hex: "#808000" },
  { name: "Brown", label: "بني / Brown", hex: "#8B5A2B" },
  { name: "Camel", label: "جملي / Camel", hex: "#C19A6B" },
  { name: "Burgundy", label: "نبيتي / Burgundy", hex: "#800020" },
  { name: "Red", label: "أحمر / Red", hex: "#DC2626" },
  { name: "Pink", label: "وردي / Pink", hex: "#FFC0CB" },
  { name: "Light Pink", label: "وردي فاتح / Light Pink", hex: "#F4C2C2" },
  { name: "Purple", label: "موف / Purple", hex: "#800080" },
  { name: "Yellow", label: "أصفر / Yellow", hex: "#FACC15" },
  { name: "Orange", label: "برتقالي / Orange", hex: "#F97316" },
];

export default function Admin() {
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [tab, setTab] = useState("products");
  const [msg, setMsg] = useState("");
  const [edit, setEdit] = useState<any>(null);
  const [galleryUploads, setGalleryUploads] = useState<File[]>([]);
  const [colorUploads, setColorUploads] = useState<Record<string, File>>({});
  const [colorPrintUploads, setColorPrintUploads] = useState<Record<string, { front?: File; back?: File }>>({});
  const [printFrontUpload, setPrintFrontUpload] = useState<File | null>(null);
  const [printBackUpload, setPrintBackUpload] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const blank = {
    name: "",
    description: "",
    price: "",
    category: "hoodie",
    audience: "men",
    image_url: "",
    back_image_url: "",
    gallery_images: [],
    color_images: {},
    color_print_images: {},
    print_front_image_url: "",
    print_back_image_url: "",
    colors: "Black, White, Beige, Gray, Navy, Brown, Olive, Burgundy",
    sizes: "S, M, L, XL",
    stock: "10",
    active: true,
  };

  const colorList = edit
    ? edit.colors
        .split(",")
        .map((x: string) => x.trim())
        .filter(Boolean)
    : [];

  useEffect(() => {
    if (!configured) return;

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));

    return () => subscription.unsubscribe();
  }, []);

  async function load() {
    const p = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    setProducts(p.data || []);

    const o = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (o.error) {
      setMsg("Orders error: " + o.error.message);
      console.log("Orders error:", o.error);
      return;
    }

    setOrders(o.data || []);
  }

  useEffect(() => {
    if (session) load();
  }, [session]);

  async function login(e: any) {
    e.preventDefault();
    setMsg("جاري تسجيل الدخول...");

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      setMsg(error?.message || "تم تسجيل الدخول");
    } catch (err: any) {
      setMsg(err?.message || String(err));
    }
  }

  async function uploadProductImage(file: File, prefix: string) {
    const originalExt = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const ext = /^[a-z0-9]+$/.test(originalExt) ? originalExt : "jpg";
    const path = `${prefix}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2)}.${ext}`;

    const { error } = await supabase.storage
      .from("product")
      .upload(path, file);

    if (error) throw error;

    return supabase.storage
      .from("product")
      .getPublicUrl(path).data.publicUrl;
  }

  async function save(e: any) {
    e.preventDefault();
    setBusy(true);
    setMsg("");

    try {
      const existingGallery = Array.isArray(edit.gallery_images)
        ? edit.gallery_images.filter((url: any) => typeof url === "string")
        : [];

      const uploadedGallery: string[] = [];

      for (let i = 0; i < galleryUploads.length; i++) {
        uploadedGallery.push(
          await uploadProductImage(galleryUploads[i], `gallery-${i + 1}`)
        );
      }

      const existingColorImages =
        edit.color_images &&
        typeof edit.color_images === "object" &&
        !Array.isArray(edit.color_images)
          ? { ...edit.color_images }
          : {};

      const updatedColorImages = { ...existingColorImages };

      for (const color of Object.keys(colorUploads)) {
        updatedColorImages[color] = await uploadProductImage(
          colorUploads[color],
          `color-${color.replace(/[^a-zA-Z0-9]/g, "-")}`
        );
      }

      const validColors = edit.colors
        .split(",")
        .map((x: string) => x.trim())
        .filter(Boolean);

      const existingColorPrintImages =
        edit.color_print_images &&
        typeof edit.color_print_images === "object" &&
        !Array.isArray(edit.color_print_images)
          ? { ...edit.color_print_images }
          : {};
      const updatedColorPrintImages: Record<string, { front?: string; back?: string }> = {
        ...existingColorPrintImages,
      };

      for (const color of validColors) {
        const oldImages = updatedColorPrintImages[color] || {};
        const nextImages: { front?: string; back?: string } = { ...oldImages };
        const uploads = colorPrintUploads[color] || {};

        if (uploads.front) {
          nextImages.front = await uploadProductImage(
            uploads.front,
            `print-${color.replace(/[^a-zA-Z0-9]/g, "-")}-front`
          );
        }
        if (uploads.back) {
          nextImages.back = await uploadProductImage(
            uploads.back,
            `print-${color.replace(/[^a-zA-Z0-9]/g, "-")}-back`
          );
        }

        if (nextImages.front || nextImages.back) {
          updatedColorPrintImages[color] = nextImages;
        } else {
          delete updatedColorPrintImages[color];
        }
      }

      const cleanedColorPrintImages: Record<string, { front?: string; back?: string }> = {};
      for (const color of validColors) {
        if (updatedColorPrintImages[color]) {
          cleanedColorPrintImages[color] = updatedColorPrintImages[color];
        }
      }

      const cleanedColorImages: Record<string, string> = {};

      for (const color of validColors) {
        if (updatedColorImages[color]) {
          cleanedColorImages[color] = updatedColorImages[color];
        }
      }

      let printFrontImage = edit.print_front_image_url || "";
      let printBackImage = edit.print_back_image_url || "";

      if (printFrontUpload) {
        printFrontImage = await uploadProductImage(
          printFrontUpload,
          "print-front"
        );
      }

      if (printBackUpload) {
        printBackImage = await uploadProductImage(
          printBackUpload,
          "print-back"
        );
      }

      const firstColorImage =
        validColors.map((color: string) => cleanedColorImages[color]).find(Boolean) || "";

      const payload = {
        name: edit.name,
        description: edit.description,
        price: Number(edit.price),
        category: edit.category,
        audience: edit.audience || "men",

        // صورة المنتج الأساسية: أول صورة لون متاحة.
        // نحتفظ بالصورة القديمة إذا لم توجد صور ألوان.
        image_url: firstColorImage || edit.image_url || "",

        // الاحتفاظ بالقيمة القديمة دون استخدامها كصورة طباعة.
        back_image_url: edit.back_image_url || "",

        gallery_images: [...existingGallery, ...uploadedGallery],
        color_images: cleanedColorImages,
        color_print_images: cleanedColorPrintImages,

        // صور الطباعة مستقلة تمامًا عن صور الألوان.
        print_front_image_url: printFrontImage,
        print_back_image_url: printBackImage,

        colors: validColors,
        sizes: edit.sizes
          .split(",")
          .map((x: string) => x.trim())
          .filter(Boolean),
        stock: Number(edit.stock),
        active: edit.active,
      };

      const result = edit.id
        ? await supabase.from("products").update(payload).eq("id", edit.id)
        : await supabase.from("products").insert(payload);

      if (result.error) {
        setMsg("Product save error: " + result.error.message);
        return;
      }

      setEdit(null);
      resetUploads();
      setMsg("تم حفظ المنتج والصور بنجاح.");
      await load();
    } catch (err: any) {
      setMsg("Error: " + (err?.message || String(err)));
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this product?")) return;

    const { error } = await supabase.from("products").delete().eq("id", id);

    setMsg(error?.message || "Deleted.");
    load();
  }

  async function status(id: string, s: string) {
    const { error } = await supabase
      .from("orders")
      .update({ status: s })
      .eq("id", id);

    if (error) setMsg(error.message);

    load();
  }

  function resetUploads() {
    setGalleryUploads([]);
    setColorUploads({});
    setColorPrintUploads({});
    setPrintFrontUpload(null);
    setPrintBackUpload(null);
  }

  if (!configured)
    return (
      <main className="wrap panel">
        <h1>KIN ADMIN</h1>
        <p>
          Connect Supabase before using the admin dashboard. Follow SETUP-AR.md
          in the project folder.
        </p>
      </main>
    );

  if (!session)
    return (
      <main className="wrap panel" style={{ maxWidth: 460, marginTop: 70 }}>
        <a href="/" className="adminlink">
          ← BACK TO STORE
        </a>
        <h1>KIN ADMIN</h1>
        <p className="muted">
          Sign in with the admin account you created in Supabase.
        </p>

        <form onSubmit={login}>
          <label className="field" style={{ margin: "14px 0" }}>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>

          <label className="field" style={{ margin: "14px 0" }}>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          <button className="btn" style={{ width: "100%" }}>
            SIGN IN
          </button>
        </form>

        {msg && <p className="danger">{msg}</p>}
      </main>
    );

  return (
    <main>
      <div className="adminbar">
        <b style={{ letterSpacing: 4 }}>KIN ADMIN</b>
        <div>
          <button onClick={() => supabase.auth.signOut()}>LOG OUT</button>
        </div>
      </div>

      <div className="wrap">
        <div className="filters" style={{ marginTop: 25 }}>
          <button
            className={"chip " + (tab === "products" ? "active" : "")}
            onClick={() => setTab("products")}
          >
            PRODUCTS ({products.length})
          </button>

          <button
            className={"chip " + (tab === "orders" ? "active" : "")}
            onClick={() => setTab("orders")}
          >
            ORDERS ({orders.length})
          </button>
        </div>

        {msg && <div className="notice">{msg}</div>}

        {tab === "products" && (
          <>
            <div className="row">
              <h1>Products</h1>
              <button
                className="btn"
                onClick={() => {
                  resetUploads();
                  setEdit({ ...blank });
                }}
              >
                + ADD PRODUCT
              </button>
            </div>

            {edit && (
              <form className="panel" onSubmit={save}>
                <div className="row">
                  <h2>{edit.id ? "Edit product" : "New product"}</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setEdit(null);
                      resetUploads();
                    }}
                  >
                    ✕
                  </button>
                </div>

                <div className="formgrid">
                  {[
                    ["name", "Product name"],
                    ["price", "Price (EGP)"],
                    ["description", "Description"],
                    ["stock", "Stock quantity"],
                    ["colors", "Colors (comma separated)"],
                    ["sizes", "Sizes (comma separated)"],
                  ].map(([k, l]) => (
                    <label className="field" key={k}>
                      {l}
                      <input
                        required={["name", "price"].includes(k)}
                        type={k === "price" || k === "stock" ? "number" : "text"}
                        value={edit[k]}
                        onChange={(e) =>
                          setEdit({ ...edit, [k]: e.target.value })
                        }
                      />
                    </label>
                  ))}

                  <div className="field full">
                    <span>إضافة لون من القائمة / Add a standard color</span>
                    <select
                      value=""
                      onChange={(e) => {
                        const selected = e.target.value;
                        if (!selected) return;
                        const current = edit.colors
                          .split(",")
                          .map((x: string) => x.trim())
                          .filter(Boolean);
                        if (!current.some((x: string) => x.toLowerCase() === selected.toLowerCase())) {
                          setEdit({ ...edit, colors: [...current, selected].join(", ") });
                        }
                      }}
                    >
                      <option value="">اختاري لونًا لإضافته...</option>
                      {COLOR_PRESETS.map((color) => (
                        <option key={color.name} value={color.name}>
                          {color.label}
                        </option>
                      ))}
                    </select>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
                      {COLOR_PRESETS.map((color) => (
                        <span key={color.name} title={`${color.label} — ${color.hex}`} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11 }}>
                          <span style={{ width: 15, height: 15, borderRadius: "50%", border: "1px solid #999", background: color.hex, display: "inline-block" }} />
                          {color.name}
                        </span>
                      ))}
                    </div>
                    <small className="muted">يمكنكِ أيضًا كتابة أسماء ألوان أخرى يدويًا في خانة Colors.</small>
                  </div>

                  <label className="field">
                    Category
                    <select
                      value={edit.category}
                      onChange={(e) =>
                        setEdit({ ...edit, category: e.target.value })
                      }
                    >
                      <option value="hoodie">Hoodie</option>
                      <option value="tee">T-shirt</option>
                    </select>
                  </label>

                  <label className="field">
                    القسم / Audience
                    <select
                      value={edit.audience || "men"}
                      onChange={(e) =>
                        setEdit({ ...edit, audience: e.target.value })
                      }
                    >
                      <option value="men">رجالي / Men</option>
                      <option value="women">حريمي / Women</option>
                      <option value="kids">أطفال / Kids</option>
                    </select>
                  </label>

                  <div className="field full">
                    <h3>1. صور المنتج حسب اللون</h3>
                    <p className="muted">
                      اكتبي أسماء الألوان في خانة Colors بالأعلى، ثم ارفعي صورة
                      مستقلة لكل لون. هذه الصور هي التي تظهر للعميل عند اختيار
                      اللون في المتجر.
                    </p>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(auto-fit, minmax(180px, 1fr))",
                        gap: 14,
                        marginTop: 12,
                      }}
                    >
                      {colorList.map((color: string) => {
                        const currentImage = edit.color_images?.[color] || "";

                        return (
                          <div
                            key={color}
                            style={{
                              border: "1px solid #ddd",
                              borderRadius: 8,
                              padding: 10,
                            }}
                          >
                            <b>{color}</b>

                            {currentImage && (
                              <img
                                src={currentImage}
                                alt={color}
                                style={{
                                  display: "block",
                                  width: "100%",
                                  height: 130,
                                  objectFit: "contain",
                                  margin: "8px 0",
                                }}
                              />
                            )}

                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                const file = e.target.files?.[0] || null;
                                if (!file) return;

                                setColorUploads((old) => ({
                                  ...old,
                                  [color]: file,
                                }));
                              }}
                            />

                            {colorUploads[color] && (
                              <small className="muted">
                                صورة جديدة: {colorUploads[color].name}
                              </small>
                            )}

                            <div style={{ borderTop: "1px solid #eee", marginTop: 12, paddingTop: 10 }}>
                              <b style={{ display: "block", fontSize: 13 }}>صور الطباعة لهذا اللون</b>
                              <small className="muted">ارفعي الوش والظهر بنفس لون القطعة.</small>
                              {(["front", "back"] as const).map((side) => {
                                const sideLabel = side === "front" ? "الوش" : "الضهر";
                                const savedUrl = edit.color_print_images?.[color]?.[side] || "";
                                const selectedFile = colorPrintUploads[color]?.[side];
                                return (
                                  <div key={`${color}-${side}`} style={{ marginTop: 9 }}>
                                    <label className="field">
                                      صورة {sideLabel} للطباعة
                                      <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (!file) return;
                                          setColorPrintUploads((old) => ({
                                            ...old,
                                            [color]: { ...(old[color] || {}), [side]: file },
                                          }));
                                        }}
                                      />
                                    </label>
                                    {savedUrl && (
                                      <img
                                        src={savedUrl}
                                        alt={`${color} ${sideLabel} print preview`}
                                        style={{ width: 90, height: 90, objectFit: "contain", display: "block", marginTop: 5 }}
                                      />
                                    )}
                                    {selectedFile && <small className="muted">ملف جديد: {selectedFile.name}</small>}
                                    {(savedUrl || selectedFile) && (
                                      <button
                                        type="button"
                                        className="danger"
                                        style={{ display: "block", marginTop: 5, fontSize: 11 }}
                                        onClick={() => {
                                          setEdit((old: any) => {
                                            const nextMap = { ...(old.color_print_images || {}) };
                                            const nextColor = { ...(nextMap[color] || {}) };
                                            delete nextColor[side];
                                            if (nextColor.front || nextColor.back) nextMap[color] = nextColor;
                                            else delete nextMap[color];
                                            return { ...old, color_print_images: nextMap };
                                          });
                                          setColorPrintUploads((old) => {
                                            const next = { ...old };
                                            const nextColor = { ...(next[color] || {}) };
                                            delete nextColor[side];
                                            if (nextColor.front || nextColor.back) next[color] = nextColor;
                                            else delete next[color];
                                            return next;
                                          });
                                        }}
                                      >
                                        حذف صورة {sideLabel}
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>

                            {currentImage && (
                              <button
                                type="button"
                                className="danger"
                                style={{
                                  display: "block",
                                  marginTop: 8,
                                  fontSize: 12,
                                }}
                                onClick={() => {
                                  const updated = {
                                    ...(edit.color_images || {}),
                                  };
                                  delete updated[color];

                                  setEdit({
                                    ...edit,
                                    color_images: updated,
                                  });

                                  setColorUploads((old) => {
                                    const next = { ...old };
                                    delete next[color];
                                    return next;
                                  });
                                }}
                              >
                                حذف صورة اللون
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="field full">
                    <h3>صور إضافية للمنتج (اختياري)</h3>
                    <p className="muted">
                      صور إضافية تظهر في معرض المنتج، وليست صور معاينة الطباعة.
                    </p>

                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) =>
                        setGalleryUploads(Array.from(e.target.files || []))
                      }
                    />

                    <small className="muted">
                      الصور الإضافية الحالية:
                    </small>

                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 10,
                        marginTop: 10,
                      }}
                    >
                      {(Array.isArray(edit.gallery_images)
                        ? edit.gallery_images
                        : []
                      ).map((url: string, index: number) => (
                        <div
                          key={`${url}-${index}`}
                          style={{ textAlign: "center" }}
                        >
                          <img
                            src={url}
                            alt={`Product gallery ${index + 1}`}
                            style={{
                              width: 75,
                              height: 90,
                              objectFit: "cover",
                              borderRadius: 6,
                              display: "block",
                            }}
                          />
                          <button
                            type="button"
                            className="danger"
                            style={{ marginTop: 4, fontSize: 12 }}
                            onClick={() =>
                              setEdit({
                                ...edit,
                                gallery_images: edit.gallery_images.filter(
                                  (_: string, i: number) => i !== index
                                ),
                              })
                            }
                          >
                            حذف
                          </button>
                        </div>
                      ))}
                    </div>

                    {galleryUploads.length > 0 && (
                      <div className="muted" style={{ marginTop: 10 }}>
                        الصور الجديدة المختارة:
                        {galleryUploads.map((file, index) => (
                          <div key={`${file.name}-${index}`}>
                            {file.name}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="field full">
                    <h3>2. صور معاينة الطباعة</h3>
                    <p className="muted">
                      هذه الصور مستقلة عن صور الألوان. العميل سيضع تصميمه فوق
                      هذه الصور عند اختيار الطباعة.
                    </p>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(auto-fit, minmax(200px, 1fr))",
                        gap: 16,
                        marginTop: 12,
                      }}
                    >
                      <div
                        style={{
                          border: "1px solid #ddd",
                          borderRadius: 8,
                          padding: 12,
                        }}
                      >
                        <b>صورة الوش للطباعة</b>
                        <p className="muted">
                          ارفعي صورة المنتج من الأمام لاستخدامها في معاينة
                          التصميم.
                        </p>

                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            setPrintFrontUpload(e.target.files?.[0] || null)
                          }
                        />

                        {edit.print_front_image_url && (
                          <img
                            src={edit.print_front_image_url}
                            alt="Print front preview"
                            style={{
                              width: "100%",
                              maxWidth: 180,
                              height: 180,
                              objectFit: "contain",
                              display: "block",
                              marginTop: 8,
                            }}
                          />
                        )}

                        {printFrontUpload && (
                          <small className="muted">
                            الصورة الجديدة: {printFrontUpload.name}
                          </small>
                        )}

                        {(edit.print_front_image_url || printFrontUpload) && (
                          <button
                            type="button"
                            className="danger"
                            style={{ display: "block", marginTop: 8 }}
                            onClick={() => {
                              setEdit({
                                ...edit,
                                print_front_image_url: "",
                              });
                              setPrintFrontUpload(null);
                            }}
                          >
                            حذف صورة الوش للطباعة
                          </button>
                        )}
                      </div>

                      <div
                        style={{
                          border: "1px solid #ddd",
                          borderRadius: 8,
                          padding: 12,
                        }}
                      >
                        <b>صورة الظهر للطباعة</b>
                        <p className="muted">
                          ارفعي صورة المنتج من الخلف لاستخدامها في معاينة
                          التصميم.
                        </p>

                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            setPrintBackUpload(e.target.files?.[0] || null)
                          }
                        />

                        {edit.print_back_image_url && (
                          <img
                            src={edit.print_back_image_url}
                            alt="Print back preview"
                            style={{
                              width: "100%",
                              maxWidth: 180,
                              height: 180,
                              objectFit: "contain",
                              display: "block",
                              marginTop: 8,
                            }}
                          />
                        )}

                        {printBackUpload && (
                          <small className="muted">
                            الصورة الجديدة: {printBackUpload.name}
                          </small>
                        )}

                        {(edit.print_back_image_url || printBackUpload) && (
                          <button
                            type="button"
                            className="danger"
                            style={{ display: "block", marginTop: 8 }}
                            onClick={() => {
                              setEdit({
                                ...edit,
                                print_back_image_url: "",
                              });
                              setPrintBackUpload(null);
                            }}
                          >
                            حذف صورة الظهر للطباعة
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <label className="field">
                    <span>Visible in store</span>
                    <input
                      type="checkbox"
                      checked={edit.active}
                      onChange={(e) =>
                        setEdit({ ...edit, active: e.target.checked })
                      }
                    />
                  </label>
                </div>

                <button
                  className="btn"
                  disabled={busy}
                  style={{ marginTop: 18 }}
                >
                  {busy ? "SAVING..." : "SAVE PRODUCT"}
                </button>
              </form>
            )}

            <div className="panel" style={{ overflowX: "auto" }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>PRODUCT</th>
                    <th>القسم</th>
                    <th>PRICE</th>
                    <th>STOCK</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td>{p.name}</td>
                      <td>{p.audience === "women" ? "حريمي" : p.audience === "kids" ? "أطفال" : "رجالي"}</td>
                      <td>EGP {p.price}</td>
                      <td>{p.stock}</td>
                      <td>{p.active ? "Visible" : "Hidden"}</td>
                      <td>
                        <button
                          onClick={() => {
                            resetUploads();
                            setEdit({
                              ...p,
                              audience: p.audience || "men",
                              back_image_url: p.back_image_url || "",
                              gallery_images: Array.isArray(p.gallery_images)
                                ? p.gallery_images
                                : [],
                              color_images:
                                p.color_images &&
                                typeof p.color_images === "object" &&
                                !Array.isArray(p.color_images)
                                  ? p.color_images
                                  : {},
                              color_print_images:
                                p.color_print_images &&
                                typeof p.color_print_images === "object" &&
                                !Array.isArray(p.color_print_images)
                                  ? p.color_print_images
                                  : {},
                              print_front_image_url:
                                p.print_front_image_url || "",
                              print_back_image_url:
                                p.print_back_image_url || "",
                              image_url: p.image_url || "",
                              price: String(p.price),
                              stock: String(p.stock),
                              colors: (p.colors || []).join(", "),
                              sizes: (p.sizes || []).join(", "),
                            });
                          }}
                        >
                          Edit
                        </button>{" "}
                        ·{" "}
                        <button
                          className="danger"
                          onClick={() => remove(p.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {!products.length && (
                <p className="muted">No products yet.</p>
              )}
            </div>
          </>
        )}

        {tab === "orders" && (
          <>
            <h1>Orders</h1>

            {orders.map((o) => {
              const shipping = Number(o.shipping_fee || 0);
              const total = Number(o.total || 0);
              const subtotal = total - shipping;

              return (
                <div className="panel" key={o.id}>
                  <div className="row">
                    <div>
                      <b>Order #{o.id.slice(0, 8)}</b>
                      <div
                        className="muted"
                        style={{ fontSize: 12, marginTop: 5 }}
                      >
                        تاريخ الطلب:{" "}
                        {o.created_at
                          ? new Date(o.created_at).toLocaleString("ar-EG", {
                              dateStyle: "short",
                              timeStyle: "short",
                              timeZone: "Africa/Cairo",
                            })
                          : "غير متوفر"}
                      </div>
                    </div>
                    <b>EGP {total}</b>
                  </div>

                  <p>
                    {o.customer_name} · {o.phone}
                  </p>

                  <p className="muted">{o.address}</p>

                  <p className="muted">
                    المحافظة: {o.governorate || "غير محددة"}
                  </p>

                  <div style={{ display: "grid", gap: 12, margin: "15px 0" }}>
                    {(o.items || []).map((x: any, index: number) => (
                      <div
                        key={index}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 12,
                          borderBottom: "1px solid #ddd",
                          paddingBottom: 12,
                        }}
                      >
                        {x.image_url ? (
                          <img
                            src={x.image_url}
                            alt={x.name || "Product"}
                            style={{
                              width: 75,
                              height: 90,
                              objectFit: "cover",
                              borderRadius: 6,
                              flexShrink: 0,
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: 75,
                              height: 90,
                              background: "#eee",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 11,
                              color: "#777",
                              flexShrink: 0,
                            }}
                          >
                            NO IMAGE
                          </div>
                        )}

                        <div>
                          <b>{x.name}</b>
                          <div className="muted">
                            {x.size} / {x.color}
                          </div>
                          <div className="muted">الكمية: {x.qty}</div>
                          <div className="muted">السعر: EGP {x.price}</div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="row">
                    <span>قيمة المنتجات</span>
                    <span>EGP {subtotal}</span>
                  </div>

                  <div className="row">
                    <span>الشحن</span>
                    <span>EGP {shipping}</span>
                  </div>

                  <div className="row">
                    <b>الإجمالي</b>
                    <b>EGP {total}</b>
                  </div>

                  <div className="row">
                    <span className="muted">Cash on delivery</span>

                    <select
                      value={o.status}
                      onChange={(e) => status(o.id, e.target.value)}
                    >
                      <option value="new">New</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="shipped">Shipped</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>
              );
            })}

            {!orders.length && <p className="muted">No orders yet.</p>}
          </>
        )}
      </div>
    </main>
  );
}
