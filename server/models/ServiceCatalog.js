import mongoose from 'mongoose';

const ServiceFormFieldSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    type: {
      type: String,
      enum: ['text', 'number', 'date', 'select', 'textarea', 'checkbox-group'],
      default: 'text'
    },
    required: { type: Boolean, default: false },
    placeholder: { type: String, default: '' },
    options: { type: [String], default: [] },
    min: { type: Number },
    max: { type: Number },
    maxLength: { type: Number },
    minLength: { type: Number }
  },
  { _id: false }
);

const ServiceItemSchema = new mongoose.Schema(
  {
    serviceId: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    startingPrice: { type: String, default: 'Custom Quote', trim: true },
    isActive: { type: Boolean, default: true },
    formFields: { type: [ServiceFormFieldSchema], default: [] },
    sortOrder: { type: Number, default: 0 }
  },
  { _id: false }
);

const ServiceCategorySchema = new mongoose.Schema(
  {
    categoryId: { type: String, required: true },
    number: { type: String, default: '01' },
    title: { type: String, required: true, trim: true },
    tagline: { type: String, default: '', trim: true },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
    services: { type: [ServiceItemSchema], default: [] }
  },
  { _id: false }
);

const PackageItemSchema = new mongoose.Schema(
  {
    packageId: { type: String, required: true },
    name: { type: String, required: true },
    price: { type: String, required: true },
    period: { type: String, default: 'per month onwards' },
    badge: { type: String, default: '' },
    recommended: { type: Boolean, default: false },
    tagline: { type: String, default: '' },
    features: { type: [String], default: [] },
    suitableFor: { type: String, default: '' },
    isActive: { type: Boolean, default: true }
  },
  { _id: false }
);

const ServiceCatalogSchema = new mongoose.Schema({
  catalogKey: { type: String, default: 'primary', unique: true },
  categories: { type: [ServiceCategorySchema], default: [] },
  packages: { type: [PackageItemSchema], default: [] },
  updatedAt: { type: Date, default: Date.now },
  updatedBy: { type: String, default: 'system' }
});

export default mongoose.model('ServiceCatalog', ServiceCatalogSchema);
