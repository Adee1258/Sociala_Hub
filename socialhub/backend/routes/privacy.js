const express = require('express');
const auth = require('../middleware/auth');
const prisma = require('../config/db');

const router = express.Router();

// @route   GET /api/privacy
// @desc    Get user privacy settings
router.get('/', auth, async (req, res) => {
  try {
    let privacy = await prisma.privacySettings.findUnique({ where: { userId: req.user.id } });
    if (!privacy) {
      privacy = await prisma.privacySettings.create({ data: { userId: req.user.id } });
    }
    res.json({ success: true, privacy });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/privacy
// @desc    Update user privacy settings
router.put('/', auth, async (req, res) => {
  try {
    const allowedFields = [
      'profileVisibility', 'whoCanFollow', 'whoCanMessage', 'whoCanSeeMyPosts',
      'whoCanSeeMyActivity', 'whoCanSeeFollowers',
      'searchByUsername', 'searchByEmail', 'searchByPhone',
      'locationSharing', 'locationApproximate',
      'whoCanTagMe', 'whoCanMentionMe', 'tagApproval',
    ];

    const data = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) data[field] = req.body[field];
    });

    const privacy = await prisma.privacySettings.upsert({
      where: { userId: req.user.id },
      create: { userId: req.user.id, ...data },
      update: data,
    });

    res.json({ success: true, privacy });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/privacy/block/:userId
// @desc    Block a user
router.post('/block/:userId', auth, async (req, res) => {
  try {
    const targetId = req.params.userId;
    if (targetId === req.user.id) {
      return res.status(400).json({ message: 'You cannot block yourself' });
    }
    await prisma.blockedUser.upsert({
      where: { blockerId_blockedId: { blockerId: req.user.id, blockedId: targetId } },
      create: { blockerId: req.user.id, blockedId: targetId },
      update: {},
    });
    res.json({ success: true, blocked: true });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/privacy/block/:userId
// @desc    Unblock a user
router.delete('/block/:userId', auth, async (req, res) => {
  try {
    await prisma.blockedUser.deleteMany({
      where: { blockerId: req.user.id, blockedId: req.params.userId },
    });
    res.json({ success: true, blocked: false });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
