import { useEffect, useState } from 'react'
import { getCategories, createCategory, updateCategory, deleteCategory, getProducts } from '../services/mockApi'
import Modal from '../components/ui/Modal'
import './Categories.css'

const EMPTY = { name: '', slug: '', image: '' }

export default function Categories() {
  const [categories, setCategories] = useState([])
  const [productCounts, setProductCounts] = useState({})
  const [loading, setLoading] = useState(true)
  const [modalMode, setModalMode] = useState(null) // 'add' | 'edit' | null
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [imagePreview, setImagePreview] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [saving, setSaving] = useState(false)

  const load = () => {
    setLoading(true)
    Promise.all([getCategories(), getProducts()]).then(([cats, products]) => {
      setCategories(cats)
      const counts = {}
      products.forEach((p) => { counts[p.category_id] = (counts[p.category_id] || 0) + 1 })
      setProductCounts(counts)
      setLoading(false)
    })
  }

  useEffect(load, [])

  const openAdd = () => { setForm(EMPTY); setImagePreview(null); setModalMode('add') }
  const openEdit = (cat) => {
    setForm({ name: cat.name, slug: cat.slug, image: cat.image })
    setImagePreview(cat.image)
    setEditingId(cat.id)
    setModalMode('edit')
  }
  const closeModal = () => { setModalMode(null); setEditingId(null) }

  const handleImageChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setImagePreview(reader.result)
    reader.readAsDataURL(file)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    const payload = { ...form, image: imagePreview || form.image }
    if (modalMode === 'edit') {
      await updateCategory(editingId, payload)
    } else {
      await createCategory(payload)
    }
    setSaving(false)
    closeModal()
    load()
  }

  const handleDelete = async (id) => {
    await deleteCategory(id)
    setConfirmDelete(null)
    load()
  }

  return (
    <div>
      <div className="page-header">
        <h1>Categories</h1>
        <button className="btn btn-gold" onClick={openAdd}>Add Category</button>
      </div>

      {loading ? (
        <div className="loading-state">Loading categories…</div>
      ) : (
        <div className="categories-admin-grid">
          {categories.map((cat) => (
            <div key={cat.id} className="card categories-admin-card">
              <img src={cat.image} alt="" className="categories-admin-thumb" />
              <h3>{cat.name}</h3>
              <p>{productCounts[cat.id] || 0} products</p>
              <div className="categories-admin-actions">
                <button className="btn btn-outline btn-sm" onClick={() => openEdit(cat)}>Edit</button>
                <button className="btn btn-danger btn-sm" onClick={() => setConfirmDelete(cat)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalMode && (
        <Modal title={modalMode === 'edit' ? 'Edit Category' : 'Add Category'} onClose={closeModal}>
          <form onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="cat-name">Name</label>
              <input id="cat-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
            </div>
            <div className="form-field">
              <label htmlFor="cat-slug">Slug</label>
              <input id="cat-slug" value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} required />
            </div>
            <div className="form-field">
              <label htmlFor="cat-image">Image</label>
              <input id="cat-image" type="file" accept="image/*" onChange={handleImageChange} />
              {imagePreview && <div className="image-preview"><img src={imagePreview} alt="Preview" /></div>}
            </div>
            <button className="btn btn-gold" type="submit" disabled={saving} style={{ width: '100%' }}>
              {saving ? 'Saving…' : 'Save Category'}
            </button>
          </form>
        </Modal>
      )}

      {confirmDelete && (
        <Modal title="Delete Category?" onClose={() => setConfirmDelete(null)}>
          <p>This will remove "{confirmDelete.name}" from the catalog.</p>
          <div className="confirm-dialog-actions">
            <button className="btn btn-outline" onClick={() => setConfirmDelete(null)}>Cancel</button>
            <button className="btn btn-danger" onClick={() => handleDelete(confirmDelete.id)}>Delete</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
