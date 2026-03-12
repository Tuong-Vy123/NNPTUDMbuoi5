const mongoose = require('mongoose')
const slugify = require('slugify')

const Category = require('./schemas/categories')
const Product = require('./schemas/products')
const Role = require('./schemas/roles')
const User = require('./schemas/users')

const { dataCategories, dataProducts } = require('./utils/data')

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/ktr'

function toSlug(value) {
  return slugify(String(value || ''), {
    replacement: '-',
    remove: undefined,
    lower: true,
    strict: true
  })
}

async function upsertRole(name, description) {
  return Role.findOneAndUpdate(
    { name },
    { $set: { name, description, isDeleted: false } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  )
}

async function upsertUser(payload) {
  const query = payload.username ? { username: payload.username } : { email: payload.email }
  return User.findOneAndUpdate(
    query,
    { $set: { ...payload, isDeleted: false } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  )
}

async function seed() {
  await mongoose.connect(MONGO_URI)
  console.log('connected:', MONGO_URI)

  const adminRole = await upsertRole('admin', 'Administrator')
  await upsertRole('user', 'User')

  await upsertUser({
    username: 'admin',
    password: '123',
    email: 'admin@gmail.com',
    fullName: 'Admin',
    status: true,
    role: adminRole._id,
    loginCount: 0
  })

  const categoryIdMap = new Map()
  const seenCategoryNames = new Set()
  let categoriesUpserted = 0
  let categoriesSkipped = 0

  for (const c of dataCategories || []) {
    const name = String(c?.name || '').trim()
    if (!name) {
      categoriesSkipped++
      continue
    }
    if (seenCategoryNames.has(name)) {
      categoriesSkipped++
      continue
    }
    seenCategoryNames.add(name)

    const doc = await Category.findOneAndUpdate(
      { name },
      {
        $set: {
          name,
          slug: c?.slug ? String(c.slug) : toSlug(name),
          image: c?.image ? String(c.image) : undefined,
          isDeleted: false
        }
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )

    if (c?.id != null) categoryIdMap.set(Number(c.id), doc._id)
    categoriesUpserted++
  }

  let productsUpserted = 0
  let productsSkipped = 0
  const seenProductTitles = new Set()

  for (const p of dataProducts || []) {
    const title = String(p?.title || '').trim()
    if (!title) {
      productsSkipped++
      continue
    }
    if (seenProductTitles.has(title)) {
      productsSkipped++
      continue
    }
    seenProductTitles.add(title)

    const oldCategoryId = Number(p?.category?.id)
    const category = categoryIdMap.get(oldCategoryId)
    if (!category) {
      productsSkipped++
      continue
    }

    const description = p?.description == null ? '' : String(p.description)

    await Product.findOneAndUpdate(
      { title },
      {
        $set: {
          title,
          slug: p?.slug ? String(p.slug) : toSlug(title),
          price: Math.max(0, Number(p?.price || 0)),
          description: description.length > 999 ? description.slice(0, 999) : description,
          category,
          images: Array.isArray(p?.images) ? p.images.map(String) : undefined,
          isDeleted: false
        }
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )
    productsUpserted++
  }

  console.log('roles/users: seeded')
  console.log('categories upserted:', categoriesUpserted, 'skipped:', categoriesSkipped)
  console.log('products upserted:', productsUpserted, 'skipped:', productsSkipped)

  await mongoose.disconnect()
}

seed().catch(async (err) => {
  console.error(err)
  try {
    await mongoose.disconnect()
  } catch (e) {}
  process.exit(1)
})
