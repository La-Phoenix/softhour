"use client";
import Image from "next/image";
import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { saveProduct, type FormState } from "../../actions";
import { CATEGORIES, SIZES } from "@/lib/constants";
import { uploadFile } from "@/lib/uploadClient";

type Initial = { id?: string; name: string; description: string; price: string; stock: string; category: string; sizes: string[]; images: string[]; video: string; status: string };
const EMPTY: Initial = { name: "", description: "", price: "", stock: "1", category: "tops", sizes: ["M"], images: [], video: "", status: "draft" };

export function ProductForm({ initial = EMPTY }: { initial?: Initial }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProduct, {});
  const [f, setF] = useState(initial); const e = state.errors ?? {};
  const [busy, setBusy] = useState<string>(""); const [progress, setProgress] = useState(0); const [upErr, setUpErr] = useState("");
  const set = (k: keyof Initial) => (ev: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((s) => ({ ...s, [k]: ev.target.value }));
  const fileRef = useRef<HTMLInputElement>(null);

  const addImages = async (files: FileList | null) => {
    if (!files?.length) return; setUpErr("");
    for (const file of Array.from(files)) {
      setBusy(file.name); setProgress(0);
      try { const url = await uploadFile(file, "image", setProgress); setF((s) => ({ ...s, images: [...s.images, url] })); }
      catch (x) { setUpErr((x as Error).message); }
    }
    setBusy(""); if (fileRef.current) fileRef.current.value = "";
  };
  const addVideo = async (files: FileList | null) => {
    const file = files?.[0]; if (!file) return; setUpErr(""); setBusy(file.name); setProgress(0);
    try { const url = await uploadFile(file, "video", setProgress); setF((s) => ({ ...s, video: url })); } catch (x) { setUpErr((x as Error).message); }
    setBusy("");
  };
  const makeCover = (i: number) => setF((s) => ({ ...s, images: [s.images[i], ...s.images.filter((_, j) => j !== i)] }));

  return (
    <form action={action} style={{ maxWidth: 860, display: "grid", gap: 16 }} noValidate>
      <input type="hidden" name="id" value={initial.id ?? ""} /><input type="hidden" name="images" value={JSON.stringify(f.images)} /><input type="hidden" name="video" value={f.video} />
      {state.error && <p className="alert" role="alert">{state.error}</p>}

      <section className="cardx" aria-labelledby="ph">
        <h2 className="sec-h" id="ph">Photos <span style={{ color: "var(--err)" }}>· required</span></h2>
        <p style={{ margin: "0 0 14px", color: "var(--muted)", fontSize: 13 }}>Add at least one photo. The first one is the cover. JPG, PNG or WebP, up to 8 MB each.</p>
        <div className="ups" data-testid="photo-list">
          {f.images.map((src, i) => (
            <div className="up" key={src + i}><Image src={src} alt={`Photo ${i + 1}`} fill sizes="112px" className={src.startsWith("/brand/") ? "feather" : ""} />
              {i === 0 ? <span className="cv">Cover</span> : <button type="button" className="mk" onClick={() => makeCover(i)}>Make cover</button>}
              <button type="button" className="x" aria-label={`Remove photo ${i + 1}`} onClick={() => setF((s) => ({ ...s, images: s.images.filter((_, j) => j !== i) }))}><span>×</span></button></div>))}
          <label className="drop"><span style={{ fontSize: 24 }}>+</span>Add photos<input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(ev) => addImages(ev.target.files)} data-testid="photo-input" aria-label="Add photos" /></label>
        </div>
        {e.images && <p className="err" role="alert" data-testid="photo-error">{e.images}</p>}
      </section>

      <section className="cardx" aria-labelledby="vd">
        <h2 className="sec-h" id="vd">Video <span style={{ color: "var(--muted)" }}>· optional</span></h2>
        <p style={{ margin: "0 0 14px", color: "var(--muted)", fontSize: 13 }}>A short clip of the fit or fabric helps customers decide. MP4, WebM or MOV, up to 60 MB.</p>
        {f.video ? <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}><span style={{ flex: 1, overflowWrap: "anywhere", fontSize: 14 }}>✓ Video added</span><button type="button" className="abtn" onClick={() => setF((s) => ({ ...s, video: "" }))}>Remove video</button></div>
          : <label className="abtn vidbtn" style={{ position: "relative" }}>Upload video<input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(ev) => addVideo(ev.target.files)} data-testid="video-input" aria-label="Upload video" /></label>}
      </section>
      {busy && <div role="status" aria-live="polite"><p style={{ margin: "0 0 6px", fontSize: 13 }}>Uploading {busy}… {progress}%</p><div className="progress"><i style={{ width: progress + "%" }} /></div></div>}
      {upErr && <p className="err" role="alert">{upErr}</p>}

      <section className="cardx" style={{ display: "grid", gap: 16 }}>
        <h2 className="sec-h">Details</h2>
        <div><label className="lab" htmlFor="p-name">Product name</label><input id="p-name" name="name" className="inp" value={f.name} onChange={set("name")} aria-invalid={e.name ? true : undefined} />{e.name && <p className="err" role="alert">{e.name}</p>}</div>
        <div><label className="lab" htmlFor="p-desc">Description</label><textarea id="p-desc" name="description" className="inp" value={f.description} onChange={set("description")} /></div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 14 }}>
          <div><label className="lab" htmlFor="p-price">Price (₦)</label><input id="p-price" name="price" className="inp" inputMode="decimal" value={f.price} onChange={set("price")} aria-invalid={e.price ? true : undefined} />{e.price && <p className="err" role="alert">{e.price}</p>}</div>
          <div><label className="lab" htmlFor="p-stock">Quantity in stock</label><input id="p-stock" name="stock" className="inp" inputMode="numeric" value={f.stock} onChange={set("stock")} /></div></div>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}><legend className="lab">Category</legend><div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {CATEGORIES.map((c) => <label key={c.slug} className="chipx" aria-pressed={f.category === c.slug} style={{ display: "inline-flex", alignItems: "center", cursor: "pointer" }}><input type="radio" name="category" value={c.slug} checked={f.category === c.slug} onChange={() => setF((s) => ({ ...s, category: c.slug }))} style={{ position: "absolute", opacity: 0 }} />{c.label}</label>)}</div></fieldset>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}><legend className="lab">Sizes available</legend><div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {SIZES.map((z) => { const on = f.sizes.includes(z); return <label key={z} className="chipx" aria-pressed={on} style={{ display: "inline-flex", alignItems: "center", cursor: "pointer", minWidth: 52, justifyContent: "center" }}><input type="checkbox" name="sizes" value={z} checked={on} onChange={() => setF((s) => ({ ...s, sizes: on ? s.sizes.filter((x) => x !== z) : [...s.sizes, z] }))} style={{ position: "absolute", opacity: 0 }} />{z}</label>; })}</div>
          {e.sizes && <p className="err" role="alert">{e.sizes}</p>}</fieldset>
      </section>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", position: "sticky", bottom: "calc(70px + env(safe-area-inset-bottom))" }}>
        <button name="intent" value="publish" className="abtn solid" disabled={pending || !!busy} data-testid="publish">{pending ? "Saving…" : "Publish product"}</button>
        <button name="intent" value="draft" className="abtn" disabled={pending || !!busy} data-testid="save-draft">Save as draft</button>
        <Link href="/admin/products" className="abtn">Cancel</Link>
      </div>
    </form>
  );
}
