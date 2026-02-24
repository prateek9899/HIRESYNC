const express = require('express');
const Application = require('../models/Application');
const Job = require('../models/Job');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');
const { calculateMatchScore } = require('../utils/matchEngine');

const router = express.Router();

// @route   POST /api/applications/invite
// @desc    Invite a candidate to apply (recruiter)
// @access  Private (recruiter)
router.post('/invite', protect, authorize('recruiter'), async (req, res) => {
    try {
        const { jobId, candidateId, message } = req.body;

        const job = await Job.findById(jobId);
        if (!job) {
            return res.status(404).json({ success: false, message: 'Job not found' });
        }

        // Verify recruiter owns job
        if (job.postedBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized' });
        }

        // Check if application already exists
        const existingApp = await Application.findOne({ job: jobId, candidate: candidateId });
        if (existingApp) {
            return res.status(400).json({ success: false, message: 'Candidate has already applied or been invited' });
        }

        // Create Invitation (Application with status 'invited')
        const application = await Application.create({
            job: jobId,
            candidate: candidateId,
            resumeText: '', // Not needed for invitation
            recruiterMessage: message,
            status: 'invited'
        });

        res.status(201).json({ success: true, application, message: 'Invitation sent successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   POST /api/applications
// @desc    Apply for a job (candidate) — runs match engine
// @access  Private (candidate)
router.post('/', protect, authorize('candidate'), async (req, res) => {
    try {
        const { jobId, resumeText, coverLetter } = req.body;

        // Check if job exists
        const job = await Job.findById(jobId);
        if (!job) {
            return res.status(404).json({ success: false, message: 'Job not found' });
        }

        // Check for duplicate application
        const existingApp = await Application.findOne({ job: jobId, candidate: req.user._id });
        if (existingApp) {
            return res.status(400).json({ success: false, message: 'You have already applied for this job' });
        }

        // Get candidate skills from profile
        const candidate = await User.findById(req.user._id);
        const candidateSkills = candidate.skills || [];

        // Use resume text from request, or fall back to profile resume
        const finalResumeText = resumeText || candidate.resume || '';

        // Run the matching engine
        const matchResult = calculateMatchScore({
            candidateSkills,
            resumeText: finalResumeText,
            jobSkills: job.skills,
            jobRequirements: job.requirements,
            jobDescription: job.description
        });

        // Auto-shortlist if match score >= 75
        const autoStatus = matchResult.totalScore >= 75 ? 'shortlisted' : 'applied';

        const application = await Application.create({
            job: jobId,
            candidate: req.user._id,
            resumeText: finalResumeText,
            coverLetter: coverLetter || '',
            status: autoStatus,
            matchScore: matchResult.totalScore,
            matchBreakdown: matchResult.breakdown
        });

        // Populate for response
        await application.populate('job', 'title company');

        res.status(201).json({
            success: true,
            application,
            matchResult: {
                totalScore: matchResult.totalScore,
                breakdown: matchResult.breakdown,
                feedback: matchResult.feedback // New: includes missingSkills, missingKeywords, matchedSkills
            },
            message: autoStatus === 'shortlisted'
                ? `Great match! You've been auto-shortlisted with a ${matchResult.totalScore}% match score!`
                : `Application submitted with a ${matchResult.totalScore}% match score.`
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/applications/my
// @desc    Get current candidate's applications
// @access  Private (candidate)
router.get('/my', protect, authorize('candidate'), async (req, res) => {
    try {
        const applications = await Application.find({ candidate: req.user._id })
            .populate('job', 'title company location salary jobType')
            .sort({ appliedAt: -1 });

        res.json({ success: true, count: applications.length, applications });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/applications/job/:jobId
// @desc    Get all applications for a specific job (recruiter)
// @access  Private (recruiter)
router.get('/job/:jobId', protect, authorize('recruiter'), async (req, res) => {
    try {
        // Verify the recruiter owns this job
        const job = await Job.findById(req.params.jobId);
        if (!job) {
            return res.status(404).json({ success: false, message: 'Job not found' });
        }
        if (job.postedBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized' });
        }

        const applications = await Application.find({ job: req.params.jobId })
            .populate('candidate', 'name email skills resume')
            .sort({ matchScore: -1 }); // Sorted by match score descending

        res.json({ success: true, count: applications.length, applications });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   PUT /api/applications/:id/status
// @desc    Update application status (recruiter)
// @access  Private (recruiter)
router.put('/:id/status', protect, authorize('recruiter'), async (req, res) => {
    try {
        const { status } = req.body;
        const validStatuses = ['applied', 'reviewed', 'shortlisted', 'rejected', 'hired'];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({ success: false, message: 'Invalid status' });
        }

        const application = await Application.findById(req.params.id).populate('job');
        if (!application) {
            return res.status(404).json({ success: false, message: 'Application not found' });
        }

        // Verify recruiter owns the job
        if (application.job.postedBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized' });
        }

        application.status = status;
        await application.save();

        res.json({ success: true, application });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   POST /api/applications/:id/accept
// @desc    Accept an invitation (candidate)
// @access  Private (candidate)
router.post('/:id/accept', protect, authorize('candidate'), async (req, res) => {
    try {
        const application = await Application.findById(req.params.id);
        if (!application) {
            return res.status(404).json({ success: false, message: 'Application not found' });
        }

        // Verify ownership
        if (application.candidate.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized' });
        }

        if (application.status !== 'invited') {
            return res.status(400).json({ success: false, message: 'Application is not in invited status' });
        }

        // Populate resumeText from candidate profile if missing
        const candidate = await User.findById(req.user._id);
        if (!application.resumeText) {
            // Check for resume text OR resume file
            if (!candidate.resume && !candidate.resumeFile) {
                return res.status(400).json({ success: false, message: 'Please upload a resume to your profile before accepting.' });
            }
            // Use extracted text, or fallback to a placeholder if only file exists
            application.resumeText = candidate.resume || 'Resume file provided (Text extraction failed or pending)';
        }

        // Run the match engine to calculate match score
        const job = await Job.findById(application.job);
        if (job) {
            const candidateSkills = candidate.skills || [];
            const matchResult = calculateMatchScore({
                candidateSkills,
                resumeText: application.resumeText,
                jobSkills: job.skills || [],
                jobRequirements: job.requirements || [],
                jobDescription: job.description || ''
            });
            application.matchScore = matchResult.totalScore;
            application.matchBreakdown = matchResult.breakdown;

            // Auto-shortlist if match score >= 75
            application.status = matchResult.totalScore >= 75 ? 'shortlisted' : 'applied';
        } else {
            application.status = 'applied';
        }

        application.appliedAt = Date.now(); // Update timestamp
        await application.save();

        res.json({ success: true, application, message: 'Invitation accepted! You have applied for the job.' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   POST /api/applications/:id/decline
// @desc    Decline an invitation (candidate)
// @access  Private (candidate)
router.post('/:id/decline', protect, authorize('candidate'), async (req, res) => {
    try {
        const application = await Application.findById(req.params.id);
        if (!application) {
            return res.status(404).json({ success: false, message: 'Application not found' });
        }

        if (application.candidate.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized' });
        }

        if (application.status !== 'invited') {
            return res.status(400).json({ success: false, message: 'Application is not in invited status' });
        }

        await application.deleteOne(); // Remove the invitation completely
        // OR: application.status = 'declined'; await application.save();

        res.json({ success: true, message: 'Invitation declined' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
