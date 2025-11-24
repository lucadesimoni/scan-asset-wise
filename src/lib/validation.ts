import { z } from 'zod';

// User Roles validation
export const userRoleSchema = z.object({
  user_id: z.string().uuid({ message: 'Must be a valid UUID' }),
  role: z.enum(['admin', 'configurator', 'viewer'], { 
    errorMap: () => ({ message: 'Must select a valid role' })
  }),
});

// Asset validation
export const assetSchema = z.object({
  name: z.string()
    .trim()
    .min(1, { message: 'Name is required' })
    .max(255, { message: 'Name must be less than 255 characters' }),
  description: z.string()
    .transform(val => val === '' ? null : val)
    .nullable()
    .refine(val => val === null || val.length <= 1000, {
      message: 'Description must be less than 1000 characters'
    }),
  asset_class_id: z.string()
    .uuid({ message: 'Must select a valid asset class' }),
  asset_subclass_id: z.string()
    .transform(val => val === '' ? null : val)
    .nullable(),
  area_id: z.string()
    .transform(val => val === '' ? null : val)
    .nullable(),
});

// Hierarchy validation
export const enterpriseSchema = z.object({
  name: z.string()
    .trim()
    .min(1, { message: 'Name is required' })
    .max(255, { message: 'Name must be less than 255 characters' }),
  code: z.string()
    .trim()
    .min(1, { message: 'Code is required' })
    .max(50, { message: 'Code must be less than 50 characters' }),
  description: z.string()
    .transform(val => val === '' ? null : val)
    .nullable()
    .refine(val => val === null || val.length <= 1000, {
      message: 'Description must be less than 1000 characters'
    }),
  google_position_link: z.string()
    .transform(val => val === '' ? null : val)
    .nullable()
    .refine(val => val === null || val.length <= 500, {
      message: 'Google position link must be less than 500 characters'
    }),
});

export const siteSchema = z.object({
  name: z.string()
    .trim()
    .min(1, { message: 'Name is required' })
    .max(255, { message: 'Name must be less than 255 characters' }),
  code: z.string()
    .trim()
    .min(1, { message: 'Code is required' })
    .max(50, { message: 'Code must be less than 50 characters' }),
  address: z.string()
    .transform(val => val === '' ? null : val)
    .nullable()
    .refine(val => val === null || val.length <= 500, {
      message: 'Address must be less than 500 characters'
    }),
  enterprise_id: z.string()
    .uuid({ message: 'Must select a valid enterprise' }),
  google_position_link: z.string()
    .transform(val => val === '' ? null : val)
    .nullable()
    .refine(val => val === null || val.length <= 500, {
      message: 'Google position link must be less than 500 characters'
    }),
});

export const buildingSchema = z.object({
  name: z.string()
    .trim()
    .min(1, { message: 'Name is required' })
    .max(255, { message: 'Name must be less than 255 characters' }),
  code: z.string()
    .trim()
    .min(1, { message: 'Code is required' })
    .max(50, { message: 'Code must be less than 50 characters' }),
  site_id: z.string()
    .uuid({ message: 'Must select a valid site' }),
  google_position_link: z.string()
    .transform(val => val === '' ? null : val)
    .nullable()
    .refine(val => val === null || val.length <= 500, {
      message: 'Google position link must be less than 500 characters'
    }),
});

export const floorSchema = z.object({
  name: z.string()
    .trim()
    .min(1, { message: 'Name is required' })
    .max(255, { message: 'Name must be less than 255 characters' }),
  code: z.string()
    .trim()
    .min(1, { message: 'Code is required' })
    .max(50, { message: 'Code must be less than 50 characters' }),
  level: z.union([
    z.coerce.number().int({ message: 'Level must be an integer' }),
    z.literal('').transform(() => null),
    z.null()
  ]),
  building_id: z.string()
    .uuid({ message: 'Must select a valid building' }),
  google_position_link: z.string()
    .transform(val => val === '' ? null : val)
    .nullable()
    .refine(val => val === null || val.length <= 500, {
      message: 'Google position link must be less than 500 characters'
    }),
});

export const areaSchema = z.object({
  name: z.string()
    .trim()
    .min(1, { message: 'Name is required' })
    .max(255, { message: 'Name must be less than 255 characters' }),
  code: z.string()
    .trim()
    .min(1, { message: 'Code is required' })
    .max(50, { message: 'Code must be less than 50 characters' }),
  floor_id: z.string()
    .uuid({ message: 'Must select a valid floor' }),
  google_position_link: z.string()
    .transform(val => val === '' ? null : val)
    .nullable()
    .refine(val => val === null || val.length <= 500, {
      message: 'Google position link must be less than 500 characters'
    }),
});

// Asset Classes validation
export const assetClassSchema = z.object({
  name: z.string()
    .trim()
    .min(1, { message: 'Name is required' })
    .max(255, { message: 'Name must be less than 255 characters' }),
  code: z.string()
    .trim()
    .min(1, { message: 'Code is required' })
    .max(50, { message: 'Code must be less than 50 characters' }),
  description: z.string()
    .transform(val => val === '' ? null : val)
    .nullable()
    .refine(val => val === null || val.length <= 1000, {
      message: 'Description must be less than 1000 characters'
    }),
});

export const assetSubclassSchema = z.object({
  name: z.string()
    .trim()
    .min(1, { message: 'Name is required' })
    .max(255, { message: 'Name must be less than 255 characters' }),
  code: z.string()
    .trim()
    .min(1, { message: 'Code is required' })
    .max(50, { message: 'Code must be less than 50 characters' }),
  description: z.string()
    .transform(val => val === '' ? null : val)
    .nullable()
    .refine(val => val === null || val.length <= 1000, {
      message: 'Description must be less than 1000 characters'
    }),
  asset_class_id: z.string()
    .uuid({ message: 'Must select a valid asset class' }),
});

// Services validation
export const serviceSchema = z.object({
  name: z.string()
    .trim()
    .min(1, { message: 'Name is required' })
    .max(255, { message: 'Name must be less than 255 characters' }),
  type: z.enum(['link', 'feedback', 'defect']).default('link'),
  url: z.string()
    .trim()
    .transform(val => val === '' ? null : val)
    .nullable()
    .refine(val => val === null || (val.length > 0 && val.length <= 500), {
      message: 'URL must be less than 500 characters'
    }),
  description: z.string()
    .transform(val => val === '' ? null : val)
    .nullable()
    .refine(val => val === null || val.length <= 1000, {
      message: 'Description must be less than 1000 characters'
    }),
  icon: z.string()
    .transform(val => val === '' ? null : val)
    .nullable()
    .refine(val => val === null || val.length <= 50, {
      message: 'Icon name must be less than 50 characters'
    }),
}).refine((data) => {
  // URL is required and must be valid only for 'link' type
  if (data.type === 'link') {
    if (!data.url) {
      return false;
    }
    try {
      new URL(data.url);
      return true;
    } catch {
      return false;
    }
  }
  return true;
}, {
  message: "Valid URL is required for link services",
  path: ["url"],
});
