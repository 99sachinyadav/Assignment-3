import Joi from 'joi';

const taxonomyNameSchema = Joi.object({
  name: Joi.string().trim().min(1).required().messages({
    'any.required': 'Name is required',
    'string.empty': 'Name cannot be empty',
  }),
});

const validateTaxonomyName = (req, res, next) => {
  console.log('[TAXONOMY DEBUG] Content-Type:', req.headers['content-type']);
  console.log('[TAXONOMY DEBUG] Body:', req.body);
  const { error } = taxonomyNameSchema.validate(req.body || {}, { abortEarly: false });
  if (error) {
    const errorMessages = error.details.map((detail) => detail.message);
    return res.status(400).json({ errors: errorMessages });
  }
  next();
};

export { validateTaxonomyName };
