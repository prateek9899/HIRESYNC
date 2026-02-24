const express = require('express');
const Job = require('../models/Job');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');
const { calculateMatchScore } = require('../utils/matchEngine');

const router = express.Router();

// @route   GET /api/jobs
// @desc    Get all active jobs (with optional search)
// @access  Public
router.get('/', async (req, res) => {
    try {
        const { search, location, jobType } = req.query;
        let query = { isActive: true };

        if (search) {
            query.$or = [
                { title: { $regex: search, $options: 'i' } },
                { company: { $regex: search, $options: 'i' } },
                { skills: { $elemMatch: { $regex: search, $options: 'i' } } }
            ];
        }
        if (location) {
            query.location = { $regex: location, $options: 'i' };
        }
        if (jobType) {
            query.jobType = jobType;
        }

        const jobs = await Job.find(query)
            .populate('postedBy', 'name company')
            .sort({ createdAt: -1 });

        res.json({ success: true, count: jobs.length, jobs });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/jobs/my
// @desc    Get jobs posted by current recruiter
// @access  Private (recruiter)
router.get('/my', protect, authorize('recruiter'), async (req, res) => {
    try {
        const jobs = await Job.find({ postedBy: req.user._id }).sort({ createdAt: -1 });
        res.json({ success: true, count: jobs.length, jobs });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/jobs/:id/top-candidates
// @desc    AI auto-filter — find best matching candidates for a job
// @access  Private (recruiter, owner)
router.get('/:id/top-candidates', protect, authorize('recruiter'), async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);
        if (!job) {
            return res.status(404).json({ success: false, message: 'Job not found' });
        }
        if (job.postedBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized' });
        }

        // Find all candidates (relaxing constraint to include those without resume text)
        const candidates = await User.find({
            role: 'candidate'
        });

        // Fetch existing applications for this job to check status
        const applications = await require('../models/Application').find({ job: req.params.id });
        const appStatusMap = {};
        applications.forEach(app => {
            appStatusMap[app.candidate.toString()] = app.status;
        });

        // Run match engine against each candidate
        const rankedCandidates = candidates.map(candidate => {
            const matchResult = calculateMatchScore({
                candidateSkills: candidate.skills || [],
                resumeText: candidate.resume || '',
                jobSkills: job.skills,
                jobRequirements: job.requirements,
                jobDescription: job.description
            });

            return {
                _id: candidate._id,
                name: candidate.name,
                email: candidate.email,
                skills: candidate.skills,
                resumeFile: candidate.resumeFile,
                resumeFileName: candidate.resumeFileName,
                bio: candidate.bio,
                matchScore: matchResult.totalScore,
                matchBreakdown: matchResult.breakdown,
                status: appStatusMap[candidate._id.toString()] || null // Add status (invited, applied, etc.)
            };
        });

        // Sort by match score descending, return top 20
        rankedCandidates.sort((a, b) => b.matchScore - a.matchScore);
        const topCandidates = rankedCandidates.slice(0, 20);

        res.json({
            success: true,
            count: topCandidates.length,
            totalCandidates: candidates.length,
            candidates: topCandidates
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/jobs/:id
// @desc    Get single job
// @access  Public
router.get('/:id', async (req, res) => {
    try {
        const job = await Job.findById(req.params.id).populate('postedBy', 'name company');
        if (!job) {
            return res.status(404).json({ success: false, message: 'Job not found' });
        }
        res.json({ success: true, job });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   POST /api/jobs
// @desc    Create a job
// @access  Private (recruiter)
router.post('/', protect, authorize('recruiter'), async (req, res) => {
    try {
        req.body.postedBy = req.user._id;
        if (!req.body.company) {
            req.body.company = req.user.company || 'Company';
        }

        const job = await Job.create(req.body);
        res.status(201).json({ success: true, job });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   PUT /api/jobs/:id
// @desc    Update a job
// @access  Private (recruiter, owner)
router.put('/:id', protect, authorize('recruiter'), async (req, res) => {
    try {
        let job = await Job.findById(req.params.id);
        if (!job) {
            return res.status(404).json({ success: false, message: 'Job not found' });
        }
        if (job.postedBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized to update this job' });
        }

        job = await Job.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true
        });

        res.json({ success: true, job });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   DELETE /api/jobs/:id
// @desc    Delete a job
// @access  Private (recruiter, owner)
router.delete('/:id', protect, authorize('recruiter'), async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);
        if (!job) {
            return res.status(404).json({ success: false, message: 'Job not found' });
        }
        if (job.postedBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized to delete this job' });
        }

        await job.deleteOne();
        res.json({ success: true, message: 'Job removed' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/jobs/trending
// @desc    Get trending skills based on active job postings
// @access  Public
router.get('/trending', async (req, res) => {
    try {
        const jobs = await Job.find({ isActive: true }).select('skills');

        const skillCounts = {};
        jobs.forEach(job => {
            job.skills.forEach(skill => {
                const normalized = skill.toLowerCase().trim();
                skillCounts[normalized] = (skillCounts[normalized] || 0) + 1;
            });
        });

        // Convert to array and sort
        const trendingSkills = Object.keys(skillCounts)
            .map(skill => ({ name: skill, count: skillCounts[skill] }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 10);

        res.json({ success: true, trendingSkills });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
