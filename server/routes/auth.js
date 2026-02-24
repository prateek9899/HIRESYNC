const express = require('express');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const upload = require('../config/multer');

const router = express.Router();

// Generate JWT
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });
};

// @route   POST /api/auth/register
// @desc    Register user
// @access  Public
router.post('/register', async (req, res) => {
    try {
        const { name, email, password, role, skills, company } = req.body;

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ success: false, message: 'User already exists' });
        }

        const user = await User.create({
            name,
            email,
            password,
            role: role || 'candidate',
            skills: skills || [],
            company: company || ''
        });

        const token = generateToken(user._id);

        res.status(201).json({
            success: true,
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                skills: user.skills,
                company: user.company
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ success: false, message: 'Please provide email and password' });
        }

        const user = await User.findOne({ email }).select('+password');
        if (!user) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        const isMatch = await user.matchPassword(password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        const token = generateToken(user._id);

        res.json({
            success: true,
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                skills: user.skills,
                company: user.company,
                resume: user.resume,
                resumeFile: user.resumeFile,
                resumeFileName: user.resumeFileName,
                bio: user.bio
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', protect, async (req, res) => {
    try {
        const user = await User.findById(req.user._id);
        res.json({ success: true, user });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   PUT /api/auth/profile
// @desc    Update profile
// @access  Private
router.put('/profile', protect, async (req, res) => {
    try {
        const { name, skills, resume, company, bio } = req.body;
        const updateData = {};
        if (name) updateData.name = name;
        if (skills) updateData.skills = skills;
        if (resume !== undefined) updateData.resume = resume;
        if (company !== undefined) updateData.company = company;
        if (bio !== undefined) updateData.bio = bio;

        const user = await User.findByIdAndUpdate(req.user._id, updateData, {
            new: true,
            runValidators: true
        });

        res.json({ success: true, user });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   POST /api/auth/upload-resume
// @desc    Upload PDF resume — extracts text and stores file
// @access  Private (candidate)
router.post('/upload-resume', protect, upload.single('resume'), async (req, res) => {
    let parser = null;
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'Please upload a PDF file' });
        }

        console.log(`[Resume Upload] File uploaded: ${req.file.originalname} (${req.file.size} bytes)`);

        // Read the uploaded PDF and extract text
        const pdfBuffer = fs.readFileSync(req.file.path);

        let extractedText = '';
        try {
            console.log('[Resume Upload] Starting PDF extraction (v2 API)...');

            // Re-require here to support v2 destructuring if needed, or rely on top-level require modification
            // However, top level require is `const pdfParse = require('pdf-parse');` currently.
            // We need `const { PDFParse } = require('pdf-parse');`
            // Let's use the property access on the existing import if possible, or re-require.
            // But top-level replace is cleaner. I will modify only this block assuming I also change imports later?
            // No, I can access it via `pdfParse.PDFParse` if the top level variable `pdfParse` holds the module exports.
            // Wait, top level `require('pdf-parse')` returns the module exports object.
            // So `pdfParse.PDFParse` should work if `pdfParse` is the module.
            // Let's verify top-level import first... 
            // Actually, to be safe and clean, I will just use `require('pdf-parse').PDFParse` inside here 
            // OR I will trust that I will update the top-level import in authorized way.
            // A safer, self-contained change is to access property. 
            // The existing top-level is: `const pdfParse = require('pdf-parse');`

            const { PDFParse } = require('pdf-parse'); // Safe local require for clarity
            parser = new PDFParse({ data: pdfBuffer });

            const pdfData = await parser.getText();

            // Clean the text: remove newlines, excessive spaces
            extractedText = pdfData.text
                .replace(/\n/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();

            console.log(`[Resume Upload] Extraction successful. Length: ${extractedText.length} chars`);
            console.log(`[Resume Upload] Preview: ${extractedText.substring(0, 100)}...`);

            if (extractedText.length < 50) {
                console.warn('[Resume Upload] Warning: Extracted text is very short.');
            }
        } catch (err) {
            console.error('[Resume Upload] PDF Parse Error:', err);
            extractedText = '';
        } finally {
            if (parser) {
                await parser.destroy();
            }
        }

        if (!extractedText) {
            return res.status(400).json({
                success: false,
                message: 'Could not extract text from this PDF. Please try a different file or ensure it is text-based (not scanned).'
            });
        }

        // Update user with resume file path and extracted text
        const user = await User.findByIdAndUpdate(
            req.user._id,
            {
                resumeFile: req.file.filename,
                resumeFileName: req.file.originalname,
                resume: extractedText
            },
            { new: true }
        );

        res.json({
            success: true,
            message: 'Resume uploaded and text extracted successfully',
            user,
            extractedText: extractedText.substring(0, 500) + '...' // Preview
        });
    } catch (error) {
        console.error('[Resume Upload] Server Error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/auth/resume/:filename
// @desc    Download/view a resume file
// @access  Private
router.get('/resume/:filename', protect, (req, res) => {
    const filePath = path.join(__dirname, '..', 'uploads', 'resumes', req.params.filename);
    if (fs.existsSync(filePath)) {
        res.sendFile(filePath);
    } else {
        res.status(404).json({ success: false, message: 'Resume file not found' });
    }
});

// @route   GET /api/auth/user/:id
// @desc    Get specific user profile (for recruiters)
// @access  Private (recruiter)
router.get('/user/:id', protect, async (req, res) => {
    try {
        // Allow recruiters to view candidate profiles
        if (req.user.role !== 'recruiter') {
            return res.status(403).json({ success: false, message: 'Not authorized' });
        }

        const user = await User.findById(req.params.id).select('-password');
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        res.json({ success: true, user });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
