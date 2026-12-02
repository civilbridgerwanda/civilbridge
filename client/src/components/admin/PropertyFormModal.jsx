import { useState } from "react";
import { Loader2 } from "lucide-react";
import Modal from "../Modal";
import RichTextEditor from "../editor/RichTextEditor";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/AuthContext";
import { sectorsOf } from "../../lib/locations";
import LocationSelect from "../LocationSelect";
import ImageGalleryField from "./ImageGalleryField";
import { firstImageUrl } from "../../lib/mediaType";

export default function PropertyFormModal({ property, onClose, onSaved }) {
  const { token } = useAuth();
  const isEdit = Boolean(property);
  const [form, setForm] = useState({
    title: property?.title || "",
    description: property?.description || "",
    property_type: property?.property_type || "house",
    price: property?.price || "",
    // Older listings hold a free-text neighbourhood here; only a real district
    // is carried into the picker, so the admin re-picks rather than saving junk.
    district: sectorsOf(property?.district).length ? property.district : "",
    sector: property?.sector || "",
    size_sqm: property?.size_sqm || "",
    bedrooms: property?.bedrooms || "",
    bathrooms: property?.bathrooms || "",
    images: property?.images?.length ? property.images : property?.image_url ? [property.image_url] : [],
    is_featured: property?.is_featured || false,
    status: property?.status || "available",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        size_sqm: form.size_sqm ? Number(form.size_sqm) : null,
        bedrooms: form.bedrooms ? Number(form.bedrooms) : null,
        bathrooms: form.bathrooms ? Number(form.bathrooms) : null,
        image_url: firstImageUrl(form.images),
      };
      const saved = isEdit
        ? await api.adminUpdateProperty(property.id, payload, token)
        : await api.adminCreateProperty(payload, token);
      onSaved(saved, isEdit);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={isEdit ? "Edit Property" : "Add Property"} onClose={onClose} maxWidth="max-w-2xl">
      {error && <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-ink-900">Title</label>
          <input
            required
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-semibold text-ink-900">Type</label>
            <select
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
              value={form.property_type}
              onChange={(e) => setForm({ ...form, property_type: e.target.value })}
            >
              <option value="house">House</option>
              <option value="apartment">Apartment</option>
              <option value="land">Land</option>
              <option value="commercial">Commercial</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-900">Price (RWF)</label>
            <input
              required
              type="number"
              min="0"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
          </div>
        </div>
        <LocationSelect
          required
          district={form.district}
          sector={form.sector}
          onChange={(loc) => setForm({ ...form, ...loc })}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-semibold text-ink-900">Size (sqm)</label>
            <input
              type="number"
              min="0"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
              value={form.size_sqm}
              onChange={(e) => setForm({ ...form, size_sqm: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-900">Bedrooms</label>
            <input
              type="number"
              min="0"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
              value={form.bedrooms}
              onChange={(e) => setForm({ ...form, bedrooms: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-900">Bathrooms</label>
            <input
              type="number"
              min="0"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
              value={form.bathrooms}
              onChange={(e) => setForm({ ...form, bathrooms: e.target.value })}
            />
          </div>
        </div>
        <ImageGalleryField images={form.images} onChange={(images) => setForm({ ...form, images })} />

        <label className="flex items-center gap-2 text-sm font-semibold text-ink-900">
          <input
            type="checkbox"
            checked={form.is_featured}
            onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 text-brand-500 focus:ring-brand-400"
          />
          Feature on homepage
        </label>
        <div>
          <label className="block text-sm font-semibold text-ink-900">Description</label>
          <div className="mt-1.5">
            <RichTextEditor value={form.description} onChange={(html) => setForm((f) => ({ ...f, description: html }))} placeholder="Describe it: layout, finishes, what makes it special..." minHeight={200} />
          </div>
        </div>
        {isEdit && (
          <div>
            <label className="block text-sm font-semibold text-ink-900">Status</label>
            <select
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="available">Available</option>
              <option value="pending">Pending</option>
              <option value="sold">Sold</option>
            </select>
          </div>
        )}
        <button
          disabled={saving}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-500 py-2.5 text-sm font-semibold text-white transition-[background-color,opacity,transform,box-shadow] duration-200 ease-[cubic-bezier(.22,.61,.36,1)] hover:-translate-y-0.5 hover:bg-brand-600 hover:shadow-md active:translate-y-0 disabled:opacity-60"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {saving ? "Saving…" : isEdit ? "Save Changes" : "Create Property"}
        </button>
      </form>
    </Modal>
  );
}
