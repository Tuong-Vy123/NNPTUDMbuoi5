const slugify = require('slugify')

const Category = require('../schemas/categories')
const Product = require('../schemas/products')
const Role = require('../schemas/roles')
const User = require('../schemas/users')

const { dataCategories, dataProducts } = require('./data')

function toSlug(value) {
  return slugify(String(value || ''), {
    replacement: '-',
    remove: undefined,
    lower: true,
    strict: true
  })
}

module.exports = async function seedIfEmpty() {
  const [roleCount, userCount, categoryCount, productCount] = await Promise.all([
    Role.countDocuments({}),
    User.countDocuments({}),
    Category.countDocuments({}),
    Product.countDocuments({})
  ])

  const shouldSeedRoles = roleCount === 0
  const shouldSeedUsers = userCount === 0
  const shouldSeedCategories = categoryCount === 0
  const shouldSeedProducts = productCount === 0

  if (!shouldSeedRoles && !shouldSeedUsers && !shouldSeedCategories && !shouldSeedProducts) return

  const categoryIdMap = new Map()

  if (shouldSeedRoles) {
    await Role.create([
      { name: 'admin', description: 'Administrator' },
      { name: 'user', description: 'User' }
    ])
  }

  if (shouldSeedUsers) {
    const adminRole = await Role.findOne({ name: 'admin' })
    await User.create([
      {
        username: 'admin',
        password: '123',
        email: 'admin@gmail.com',
        fullName: 'Admin',
        status: true,
        role: adminRole ? adminRole._id : undefined,
        loginCount: 0
      }
    ])
  }

  if (shouldSeedCategories) {
    const seen = new Set()
    for (const c of dataCategories || []) {
      const name = String(c?.name || '').trim()
      if (!name) continue
      if (seen.has(name)) continue
      seen.add(name)

      const doc = await Category.create({
        name,
        slug: c?.slug ? String(c.slug) : toSlug(name),
        image: c?.image ? String(c.image) : undefined
      })

      if (c?.id != null) categoryIdMap.set(Number(c.id), doc._id)
    }
  } else if (shouldSeedProducts) {
    const cats = await Category.find({ isDeleted: false }).select('_id name')
    for (const c of dataCategories || []) {
      if (c?.id == null) continue
      const match = cats.find((x) => x.name === String(c?.name || '').trim())
      if (match) categoryIdMap.set(Number(c.id), match._id)
    }
  }

  if (shouldSeedProducts) {
    const seenTitles = new Set()
    for (const p of dataProducts || []) {
      const title = String(p?.title || '').trim()
      if (!title) continue
      if (seenTitles.has(title)) continue
      seenTitles.add(title)

      const oldCategoryId = Number(p?.category?.id)
      const category = categoryIdMap.get(oldCategoryId)
      if (!category) continue

      const description = p?.description == null ? '' : String(p.description)
      await Product.create({
        title,
        slug: p?.slug ? String(p.slug) : toSlug(title),
        price: Math.max(0, Number(p?.price || 0)),
        description: description.length > 999 ? description.slice(0, 999) : description,
        category,
        images: Array.isArray(p?.images) ? p.images.map(String) : undefined
      })
    }
  }
}
