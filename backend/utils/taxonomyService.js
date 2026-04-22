import Category from '../models/Category.js';
import Tag from '../models/Tag.js';

export const normalizeName = (value) => value?.trim();

export const normalizeTags = (tags = []) => {
  const cleanedTags = tags
    .map((tag) => normalizeName(tag))
    .filter(Boolean);

  return [...new Set(cleanedTags)];
};

export const ensureCategoryExists = async (userId, categoryName) => {
  const normalizedCategory = normalizeName(categoryName);

  if (!normalizedCategory) {
    return null;
  }

  await Category.findOneAndUpdate(
    { userId, name: normalizedCategory },
    { userId, name: normalizedCategory },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return normalizedCategory;
};

export const ensureTagsExist = async (userId, tags = []) => {
  const normalizedTags = normalizeTags(tags);

  if (normalizedTags.length === 0) {
    return [];
  }

  await Promise.all(
    normalizedTags.map((tagName) =>
      Tag.findOneAndUpdate(
        { userId, name: tagName },
        { userId, name: tagName },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      )
    )
  );

  return normalizedTags;
};
