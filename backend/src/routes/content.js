/* Texts of the home page and the order of its sections. Everybody reads, an administrator changes. */
const express = require('express');
const { SiteContent, SectionOrder } = require('../models');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { ApiError, route } = require('../lib/errors');
const { whole, list, text } = require('../lib/input');

const router = express.Router();

router.get('/', route(async (req, res) => {
  const contents = await SiteContent.findAll({ limit: 200 });
  res.json(Object.fromEntries(contents.map((item) => [item.sectionKey, item.content])));
}));

const sections = () => SectionOrder.findAll({ order: [['position', 'ASC']], limit: 50 });

router.get('/sections', route(async (req, res) => {
  res.json(await sections());
}));

router.put('/sections', authenticate, requireAdmin, route(async (req, res) => {
  for (const item of list(req.body, 'sections', { max: 50 })) {
    await SectionOrder.update(
      { position: whole(item.position, 'position', { min: 0, max: 1000 }), isVisible: item.isVisible === true, ...(item.title !== undefined && { title: text(item.title, 'title', { max: 100 }) }) },
      { where: { id: whole(item.id, 'id') } },
    );
  }
  res.json(await sections());
}));

/* After /sections, or this route would take those requests for a content key called "sections". */
router.put('/:key', authenticate, requireAdmin, route(async (req, res) => {
  if (!/^[a-z][a-z0-9_]{1,59}$/.test(req.params.key)) throw new ApiError(400, 'invalid', 'The key is not valid.');
  const content = text(req.body?.content, 'content', { max: 5000 });
  const [item, created] = await SiteContent.findOrCreate({ where: { sectionKey: req.params.key }, defaults: { content, type: 'text' } });
  if (!created) await item.update({ content });
  res.json(item);
}));

module.exports = router;
