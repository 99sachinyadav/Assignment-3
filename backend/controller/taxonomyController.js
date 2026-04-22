import Category from '../models/Category.js';
import Tag from '../models/Tag.js';
import Task from '../models/Task.js';
import { formatDateTime } from '../utils/dateTime.js';
import { normalizeName } from '../utils/taxonomyService.js';

const formatTaxonomyItem = (item) => {
  const object = typeof item.toObject === 'function' ? item.toObject() : { ...item };

  return {
    ...object,
    createdAt: formatDateTime(object.createdAt),
    updatedAt: formatDateTime(object.updatedAt),
  };
};

const createCategory = async (req, res) => {
  try {
    const name = normalizeName(req.body?.name);

    const existingCategory = await Category.findOne({ userId: req.userId, name });
    if (existingCategory) {
      res.status(400);
      throw new Error('Category already exists');
    }

    const category = await Category.create({
      name,
      userId: req.userId,
    });

    res.status(201).json(formatTaxonomyItem(category));
  } catch (error) {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    res.status(statusCode).json({ message: error.message });
  }
};

const getCategories = async (req, res) => {
  try {
    const categories = await Category.find({ userId: req.userId }).sort({ name: 1 });
    res.json(categories.map((category) => formatTaxonomyItem(category)));
  } catch (error) {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    res.status(statusCode).json({ message: error.message });
  }
};

const updateCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      res.status(404);
      throw new Error('Category not found');
    }

    if (category.userId !== req.userId) {
      res.status(403);
      throw new Error('User not authorized to update this category');
    }

    const newName = normalizeName(req.body?.name);
    console.log(newName);

    const duplicateCategory = await Category.findOne({
      _id: { $ne: category._id },
      userId: req.userId,
      name: newName,
    });

    if (duplicateCategory) {
      res.status(400);
      throw new Error('Another category with this name already exists');
    }

    const oldName = category.name;
    category.name = newName;
    const updatedCategory = await category.save();

    await Task.updateMany(
      { userId: req.userId, category: oldName },
      { $set: { category: newName } }
    );

    res.json(formatTaxonomyItem(updatedCategory));
  } catch (error) {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    res.status(statusCode).json({ message: error.message });
  }
};

const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      res.status(404);
      throw new Error('Category not found');
    }

    if (category.userId !== req.userId) {
      res.status(403);
      throw new Error('User not authorized to delete this category');
    }

    await Task.updateMany(
      { userId: req.userId, category: category.name },
      { $set: { category: 'General' } }
    );

    await category.deleteOne();
    res.json({ message: 'Category removed successfully and related tasks moved to General' });
  } catch (error) {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    res.status(statusCode).json({ message: error.message });
  }
};

const createTag = async (req, res) => {
  try {
    const name = normalizeName(req.body?.name);

    const existingTag = await Tag.findOne({ userId: req.userId, name });
    if (existingTag) {
      res.status(400);
      throw new Error('Tag already exists');
    }

    const tag = await Tag.create({
      name,
      userId: req.userId,
    });

    res.status(201).json(formatTaxonomyItem(tag));
  } catch (error) {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    res.status(statusCode).json({ message: error.message });
  }
};

const getTags = async (req, res) => {
  try {
    const tags = await Tag.find({ userId: req.userId }).sort({ name: 1 });
    res.json(tags.map((tag) => formatTaxonomyItem(tag)));
  } catch (error) {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    res.status(statusCode).json({ message: error.message });
  }
};

const updateTag = async (req, res) => {
  try {
    const tag = await Tag.findById(req.params.id);

    if (!tag) {
      res.status(404);
      throw new Error('Tag not found');
    }

    if (tag.userId !== req.userId) {
      res.status(403);
      throw new Error('User not authorized to update this tag');
    }

    const newName = normalizeName(req.body?.name);

    const duplicateTag = await Tag.findOne({
      _id: { $ne: tag._id },
      userId: req.userId,
      name: newName,
    });

    if (duplicateTag) {
      res.status(400);
      throw new Error('Another tag with this name already exists');
    }

    const oldName = tag.name;
    tag.name = newName;
    const updatedTag = await tag.save();

    await Task.updateMany(
      { userId: req.userId, tags: oldName },
      { $set: { 'tags.$[item]': newName } },
      { arrayFilters: [{ item: oldName }] }
    );

    res.json(formatTaxonomyItem(updatedTag));
  } catch (error) {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    res.status(statusCode).json({ message: error.message });
  }
};

const deleteTag = async (req, res) => {
  try {
    const tag = await Tag.findById(req.params.id);

    if (!tag) {
      res.status(404);
      throw new Error('Tag not found');
    }

    if (tag.userId !== req.userId) {
      res.status(403);
      throw new Error('User not authorized to delete this tag');
    }

    await Task.updateMany(
      { userId: req.userId, tags: tag.name },
      { $pull: { tags: tag.name } }
    );

    await tag.deleteOne();
    res.json({ message: 'Tag removed successfully from tag list and related tasks' });
  } catch (error) {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    res.status(statusCode).json({ message: error.message });
  }
};

export {
  createCategory,
  getCategories,
  updateCategory,
  deleteCategory,
  createTag,
  getTags,
  updateTag,
  deleteTag,
};
