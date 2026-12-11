const mongoose = require('mongoose');
const { z } = require('zod');
const User = require('../models/User');

const MAX_SKILLS_OFFERED = 20;
const MAX_SKILLS_WANTED = 20;

const PUBLIC_USER_FIELDS =
  'name bio avatarUrl skillsOffered skillsWanted ratingAvg ratingCount createdAt updatedAt';

const skillNameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Skill name cannot be empty')
  .max(50, 'Skill name must be at most 50 characters');

const skillOfferedItemSchema = z.object({
  skill: skillNameSchema,
  level: z.enum(['beginner', 'intermediate', 'advanced']),
});

const deduplicateSkillsOffered = (items) => {
  const seen = new Set();
  const result = [];
  for (const item of items) {
    if (!seen.has(item.skill)) {
      seen.add(item.skill);
      result.push(item);
    }
  }
  return result;
};

const deduplicateStrings = (items) => [...new Set(items)];

const isValidAvatarUrl = (val) => {
  if (val === '') return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const updateMeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be at most 100 characters')
    .optional(),
  bio: z
    .string()
    .trim()
    .max(500, 'Bio must be at most 500 characters')
    .optional(),
  avatarUrl: z
    .string()
    .trim()
    .max(500, 'Avatar URL must be at most 500 characters')
    .refine(isValidAvatarUrl, 'Avatar URL must be a valid http(s) URL')
    .optional(),
  skillsOffered: z
    .array(skillOfferedItemSchema)
    .max(MAX_SKILLS_OFFERED, `You can offer at most ${MAX_SKILLS_OFFERED} skills`)
    .transform(deduplicateSkillsOffered)
    .optional(),
  skillsWanted: z
    .array(skillNameSchema)
    .max(MAX_SKILLS_WANTED, `You can want at most ${MAX_SKILLS_WANTED} skills`)
    .transform(deduplicateStrings)
    .optional(),
});

const userIdParamSchema = z
  .string()
  .refine(
    (id) => /^[0-9a-fA-F]{24}$/.test(id) && mongoose.Types.ObjectId.isValid(id),
    'Invalid user ID'
  );

const searchUsersQuerySchema = z.object({
  skill: z
    .string()
    .trim()
    .toLowerCase()
    .max(50, 'Skill query must be at most 50 characters')
    .optional(),
  page: z.coerce.number().int().min(1, 'Page must be at least 1').default(1),
  limit: z.coerce
    .number()
    .int()
    .min(1, 'Limit must be at least 1')
    .max(50, 'Limit must be at most 50')
    .default(20),
});

// Explicitly pick only public profile fields (excludes email, role, emailVerified, passwordHash)
const formatPublicUser = (user) => ({
  _id: user._id,
  name: user.name,
  bio: user.bio ?? '',
  avatarUrl: user.avatarUrl ?? '',
  skillsOffered: user.skillsOffered ?? [],
  skillsWanted: user.skillsWanted ?? [],
  ratingAvg: user.ratingAvg ?? 0,
  ratingCount: user.ratingCount ?? 0,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

// PUT /api/users/me
const updateMe = async (req, res, next) => {
  try {
    const allowedFields = ['name', 'bio', 'avatarUrl', 'skillsOffered', 'skillsWanted'];
    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.json({ user: req.user });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    ).select('-passwordHash');

    if (!updatedUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user: updatedUser });
  } catch (err) {
    next(err);
  }
};

// GET /api/users/:id
const getUserById = async (req, res, next) => {
  try {
    const idResult = userIdParamSchema.safeParse(req.params.id);
    if (!idResult.success) {
      const issue = idResult.error.issues[0];
      return res.status(400).json({ message: issue?.message || 'Invalid user ID' });
    }

    const user = await User.findById(idResult.data).select(PUBLIC_USER_FIELDS).lean();
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user: formatPublicUser(user) });
  } catch (err) {
    next(err);
  }
};

// GET /api/users?skill=
const searchUsers = async (req, res, next) => {
  try {
    const queryResult = searchUsersQuerySchema.safeParse(req.query);
    if (!queryResult.success) {
      const issue = queryResult.error.issues[0];
      const message = issue
        ? `${issue.path.join('.') || 'query'}: ${issue.message}`
        : 'Invalid query parameters';
      return res.status(400).json({ message });
    }

    const { skill, page, limit } = queryResult.data;
    const filter = { emailVerified: true };
    if (skill) {
      filter['skillsOffered.skill'] = skill;
    }

    const skip = (page - 1) * limit;
    const [users, total] = await Promise.all([
      User.find(filter)
        .select(PUBLIC_USER_FIELDS)
        .sort({ ratingAvg: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    res.json({
      users: users.map(formatPublicUser),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  MAX_SKILLS_OFFERED,
  MAX_SKILLS_WANTED,
  PUBLIC_USER_FIELDS,
  updateMeSchema,
  userIdParamSchema,
  searchUsersQuerySchema,
  formatPublicUser,
  updateMe,
  getUserById,
  searchUsers,
};
